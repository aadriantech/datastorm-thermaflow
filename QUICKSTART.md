# ThermaFlow Quick Start Guide

Get up and running with ThermaFlow in under 5 minutes.

## Prerequisites

Before running ThermaFlow, ensure you have the following installed:

### Required Software

#### 1. Docker & Docker Compose

ThermaFlow uses Docker containers for a consistent development environment across all platforms.

**macOS**:
```bash
# Install Docker Desktop (includes Docker Compose)
# Download from: https://docs.docker.com/desktop/install/mac-install/
# Or via Homebrew:
brew install --cask docker
```

**Windows**:
```bash
# Option 1: Docker Desktop (recommended)
# Download from: https://docs.docker.com/desktop/install/windows-install/
# Requires WSL 2 (see below)

# Option 2: Docker with WSL 2 backend
# Follow the WSL 2 installation guide below first
```

**Linux (Ubuntu/Debian)**:
```bash
# Install Docker Engine
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Install Docker Compose
sudo apt-get update
sudo apt-get install docker-compose-plugin

# Add your user to docker group (optional, avoids using sudo)
sudo usermod -aG docker $USER
newgrp docker
```

**Linux (Fedora/RHEL)**:
```bash
# Install Docker Engine
sudo dnf -y install dnf-plugins-core
sudo dnf config-manager --add-repo https://download.docker.com/linux/fedora/docker-ce.repo
sudo dnf install docker-ce docker-ce-cli containerd.io docker-compose-plugin

# Start Docker service
sudo systemctl start docker
sudo systemctl enable docker
```

**Verify Installation**:
```bash
# Check Docker version
docker --version
# Expected output: Docker version 24.x.x or higher

# Check Docker Compose version
docker compose version
# Expected output: Docker Compose version v2.x.x or higher

# Test Docker installation
docker run hello-world
```

#### 2. WSL 2 (Windows Only)

Windows users must install WSL 2 (Windows Subsystem for Linux) to run Docker Desktop.

**Installation Steps**:
```powershell
# Open PowerShell as Administrator and run:
wsl --install

# This installs:
# - WSL 2
# - Ubuntu (default Linux distribution)
# - Virtual Machine Platform

# Restart your computer after installation

# Verify WSL 2 is installed
wsl --list --verbose
# Expected output: Ubuntu should show VERSION 2
```

**Troubleshooting WSL 2**:
```powershell
# If Ubuntu shows VERSION 1, upgrade it:
wsl --set-version Ubuntu 2

# Set WSL 2 as default
wsl --set-default-version 2
```

**Resources**:
- [WSL 2 Installation Guide](https://docs.microsoft.com/en-us/windows/wsl/install)
- [Docker Desktop WSL 2 Backend](https://docs.docker.com/desktop/wsl/)

### Optional Software (for non-Docker development)

If you prefer to run ThermaFlow without Docker:

#### Node.js & npm

```bash
# macOS (via Homebrew)
brew install node@20

# Windows (via installer)
# Download from: https://nodejs.org/en/download/
# Install Node.js 20.x LTS

# Linux (Ubuntu/Debian)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Verify installation
node --version  # Should be v20.x or higher
npm --version   # Should be 10.x or higher
```

### System Requirements

1. **RAM**: 4GB minimum, 8GB recommended (for processing large CSV files)
2. **Disk Space**: 2GB free space
3. **Browser**: Modern browser with Web Worker support
   - Chrome 90+
   - Firefox 88+
   - Safari 15.4+
   - Edge 90+

### Installation Guides

**Docker Installation**:
- [Docker Desktop for Mac](https://docs.docker.com/desktop/install/mac-install/)
- [Docker Desktop for Windows](https://docs.docker.com/desktop/install/windows-install/)
- [Docker Engine for Linux](https://docs.docker.com/engine/install/)
- [Docker Compose Installation](https://docs.docker.com/compose/install/)

**Docker Compose**:
- Docker Desktop (Mac/Windows): Docker Compose is included
- Linux: Install `docker-compose-plugin` separately (see above)

**WSL 2 Resources**:
- [Official WSL Documentation](https://docs.microsoft.com/en-us/windows/wsl/)
- [WSL 2 Installation Guide](https://docs.microsoft.com/en-us/windows/wsl/install)
- [Best Practices for WSL](https://docs.microsoft.com/en-us/windows/wsl/setup/environment)

### Quick Verification Checklist

Before proceeding, verify:

- [ ] Docker is installed and running: `docker --version`
- [ ] Docker Compose is installed: `docker compose version`
- [ ] (Windows only) WSL 2 is installed and running: `wsl --list --verbose`
- [ ] Docker daemon is running: `docker ps` (should not error)
- [ ] You have internet connection (to pull Docker images)

### Troubleshooting Prerequisites

**Docker daemon not running**:
```bash
# macOS/Windows: Start Docker Desktop application
# Linux:
sudo systemctl start docker
```

**Permission denied (Linux)**:
```bash
# Add your user to docker group
sudo usermod -aG docker $USER
# Log out and log back in, or run:
newgrp docker
```

**WSL 2 issues (Windows)**:
```powershell
# Check WSL version
wsl --list --verbose

# Update WSL
wsl --update

# Restart WSL
wsl --shutdown
```

**Docker Compose not found**:
```bash
# If you have docker-compose (v1) but not docker compose (v2)
# Use: docker-compose up dev
# Or upgrade to Docker Compose v2
```

---

## Production Quick Start

**For evaluators, reviewers, or end users who just want to use the application.**

### 1. Start Production Server

```bash
# Clone or navigate to the project
cd thermaflow

# Start production server (optimized build)
docker compose up prod
```

### 2. Open Application

```bash
# Browser will open automatically, or visit:
open http://localhost:3000
```

### 3. Try It Out

1. **Upload a CSV file**: Drag & drop or click the upload area
2. **Auto-Detection**: Wait for location IDs to be scanned (~1-2 seconds)
3. **Select Location**: Choose from the dropdown or enter manually
4. **Click "Calculate Average Temperature"**
5. **View Results**: See average temperature, record count, and processing time

### Test with Sample Data

**Option 1: Small Test File (included)**
- File: `tests/fixtures/valid-temperature.csv`
- The application will auto-detect available location IDs
- Try location ID: `Indian Bay D-IBS` (Expected: 8.43°C from 4 records)

**Option 2: Real DataStream Data**
- Download 638KB file: [DOI: 10.25976/vahx-dq27](https://doi.org/10.25976/vahx-dq27)
- Download 387MB file: [DOI: 10.25976/lk09-0b65](https://doi.org/10.25976/lk09-0b65)
- Location IDs are automatically detected after upload
- Select any location from the dropdown menu

### Production Features

- ✅ Optimized production build
- ✅ Faster load times
- ✅ Minified assets
- ✅ Ready for deployment
- ✅ Runs on port 3000

### Stop Production Server

```bash
# Press Ctrl+C in the terminal, or:
docker compose down
```

---

## Development Quick Start

**For developers who want to modify code, run tests, or contribute.**

### 1. Start Development Server

```bash
# Clone or navigate to the project
cd thermaflow

# Start development server (with hot reload)
docker compose up dev
```

### 2. Open Application

```bash
# Browser will open automatically, or visit:
open http://localhost:5173
```

### 3. Development Features

The development server includes:
- ✅ Hot reload (changes appear instantly)
- ✅ Environment variables pre-configured
- ✅ All dependencies installed in container
- ✅ Isolated development environment
- ✅ Runs on port 5173

### 4. Running Tests

```bash
# Unit tests (587 passing - 98.5% coverage)
docker compose exec dev npm test

# E2E tests (27 scenarios - available locally and in Docker)
docker compose exec dev npm run test:e2e

# E2E tests in headless mode (for CI/Docker)
docker compose exec dev npm run test:e2e:headless

# Or run E2E tests using the dedicated test container
docker compose up test

# Watch mode (re-run on file changes)
docker compose exec dev npm test -- --watch

# Coverage report
docker compose exec dev npm test -- --coverage
```

### 5. Code Quality Checks

```bash
# Lint code
docker compose exec dev npm run lint

# Type checking
docker compose exec dev npm run check

# Format code
docker compose exec dev npm run format
```

### 6. Build for Production

```bash
# Create optimized production build
docker compose exec dev npm run build

# Preview production build locally
docker compose exec dev npm run preview
```

### 7. Performance Testing

```bash
# Visit the performance testing page:
open http://localhost:5173/performance
```

Features:
- Upload large CSV files (387MB supported)
- Test multiple location IDs
- View memory profiling (Chrome/Edge only)
- Export results to CSV

### Development Workflow

```bash
# 1. Make code changes (hot reload will update browser)
# 2. Run tests to verify changes
docker compose exec dev npm test

# 3. Check code quality
docker compose exec dev npm run lint
docker compose exec dev npm run check

# 4. Format code before committing
docker compose exec dev npm run format
```

### Stop Development Server

```bash
# Press Ctrl+C in the terminal, or:
docker compose down
```

---

## Testing with Real Data

Large dataset (387MB) available at:
- **File**: DOI: 10.25976/lk09-0b65
- **Size**: 387MB, ~6 million records
- **Processing Time**: ~8 seconds
- **Location IDs**: Automatically detected on upload

The application will scan the CSV and show available locations in a dropdown. You can also enter location IDs manually if preferred.

---

## Common Issues

### Port Already in Use

**Production (3000)** or **Development (5173)** port already in use:

```bash
# Stop other services
docker compose down

# Or change the port in docker-compose.yml
```

### Container Build Fails

```bash
# Rebuild containers from scratch
docker compose down
docker compose build --no-cache dev
docker compose up dev
```

### Large Files Not Processing

1. Check browser console for errors
2. Ensure file is valid CSV format
3. Try with a smaller test file first (`tests/fixtures/valid-temperature.csv`)
4. Verify enough memory allocated to Docker (recommend 4GB+)

### Tests Failing

```bash
# Clear cache and re-run
docker compose exec dev npm test -- --clearCache
docker compose exec dev npm test
```

---

## Next Steps

### For Production Users

- 📖 Read the full [README.md](./README.md) for feature documentation
- 📊 Try performance testing at `/performance` route
- 🔍 Review [PERFORMANCE.md](./docs/PERFORMANCE.md) for performance details

### For Developers

- 🏗️ Review [ARCHITECTURE.md](./docs/ARCHITECTURE.md) to understand the system design
- 🔌 Check [INTEGRATION.md](./docs/INTEGRATION.md) for customization options
- 📚 Read [API.md](./docs/API.md) for API reference
- ✅ Check [TODOLIST.md](./TODOLIST.md) for implementation status

---

## Quick Reference

| Purpose | Command | Port |
|---------|---------|------|
| **Production** | `docker compose up prod` | 3000 |
| **Development** | `docker compose up dev` | 5173 |
| **Run Tests** | `docker compose exec dev npm test` | - |
| **Run E2E** | `docker compose exec dev npm run test:e2e` | - |
| **Stop Server** | `docker compose down` | - |

---

**Ready to start?**

- **Production**: `docker compose up prod` → http://localhost:3000
- **Development**: `docker compose up dev` → http://localhost:5173
