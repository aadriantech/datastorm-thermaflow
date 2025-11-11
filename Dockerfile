# ============================================
# Build Stage
# ============================================
FROM node:20-alpine AS builder

# Set working directory
WORKDIR /app

# Accept build arguments for environment variables
ARG MAX_FILE_SIZE_BYTES=524288000
ARG FILE_SIZE_WARNING_THRESHOLD=104857600
ARG MAX_LOCATION_ID_LENGTH=200
ARG PROGRESS_UPDATE_INTERVAL=10
ARG CHUNK_SIZE_BYTES=1048576
ARG ESTIMATED_BYTES_PER_ROW=500
ARG UI_DEBOUNCE_MS=500
ARG WORKER_TIMEOUT_MS=300000

# Set environment variables for build
ENV MAX_FILE_SIZE_BYTES=${MAX_FILE_SIZE_BYTES}
ENV FILE_SIZE_WARNING_THRESHOLD=${FILE_SIZE_WARNING_THRESHOLD}
ENV MAX_LOCATION_ID_LENGTH=${MAX_LOCATION_ID_LENGTH}
ENV PROGRESS_UPDATE_INTERVAL=${PROGRESS_UPDATE_INTERVAL}
ENV CHUNK_SIZE_BYTES=${CHUNK_SIZE_BYTES}
ENV ESTIMATED_BYTES_PER_ROW=${ESTIMATED_BYTES_PER_ROW}
ENV UI_DEBOUNCE_MS=${UI_DEBOUNCE_MS}
ENV WORKER_TIMEOUT_MS=${WORKER_TIMEOUT_MS}

# Copy package files
COPY package.json package-lock.json ./

# Install dependencies (including devDependencies for build)
RUN npm ci

# Copy source code
COPY . .

# Build the application (env vars are baked in here)
RUN npm run build

# ============================================
# Test Stage (for E2E tests with Playwright)
# ============================================
FROM node:20 AS tester

# Set working directory
WORKDIR /app

# Copy package files
COPY package.json package-lock.json ./

# Install ALL dependencies (including Playwright)
RUN npm ci

# Install Playwright browsers and system dependencies
RUN npx playwright install --with-deps chromium firefox webkit

# Copy source code
COPY . .

# Build the application for testing
RUN npm run build

# Default command runs E2E tests in headless mode
CMD ["npm", "run", "test:e2e:headless"]

# ============================================
# Production Stage
# ============================================
FROM node:20-alpine AS runner

# Set working directory
WORKDIR /app

# Copy built application from builder
COPY --from=builder /app/build ./build
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/package-lock.json ./package-lock.json

# Install production dependencies only
RUN npm ci --omit=dev

# Set environment variables
ENV NODE_ENV=production
ENV PORT=3000

# Expose application port
EXPOSE 3000

# Add health check (using wget since curl is not in alpine by default)
HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://0.0.0.0:3000 || exit 1

# Run as non-root user for security
USER node

# Start the application
CMD ["node", "build"]
