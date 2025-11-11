/**
 * Application Configuration
 *
 * Centralized configuration management with environment variable support.
 * All configuration values are loaded from environment variables with sensible defaults.
 *
 * @module config
 */

/**
 * Parse integer from environment variable with fallback
 */
function getEnvInt(key: string, defaultValue: number): number {
	if (typeof process === 'undefined' || !process.env) {
		return defaultValue;
	}
	const value = process.env[key];
	if (value === undefined || value === '') {
		return defaultValue;
	}
	const parsed = parseInt(value, 10);
	return isNaN(parsed) ? defaultValue : parsed;
}

/**
 * Parse boolean from environment variable with fallback
 */
function getEnvBool(key: string, defaultValue: boolean): boolean {
	if (typeof process === 'undefined' || !process.env) {
		return defaultValue;
	}
	const value = process.env[key];
	if (value === undefined || value === '') {
		return defaultValue;
	}
	return value.toLowerCase() === 'true' || value === '1';
}

/**
 * Parse string from environment variable with fallback
 */
function getEnvString(key: string, defaultValue: string): string {
	if (typeof process === 'undefined' || !process.env) {
		return defaultValue;
	}
	return process.env[key] || defaultValue;
}

/**
 * File upload configuration
 */
export const fileConfig = {
	/**
	 * Maximum file size in bytes (default: 500MB)
	 */
	maxFileSize: getEnvInt('MAX_FILE_SIZE_BYTES', 524288000),

	/**
	 * File size warning threshold in bytes (default: 100MB)
	 * Files larger than this will show a warning but still be accepted
	 */
	warningThreshold: getEnvInt('FILE_SIZE_WARNING_THRESHOLD', 104857600),

	/**
	 * Maximum length for location ID strings (default: 200 characters)
	 */
	maxLocationIdLength: getEnvInt('MAX_LOCATION_ID_LENGTH', 200),

	/**
	 * Accepted file types
	 */
	acceptedTypes: ['text/csv', 'application/csv', 'text/plain'] as const,

	/**
	 * Accepted file extensions
	 */
	acceptedExtensions: ['.csv'] as const
} as const;

/**
 * Processing configuration
 */
export const processingConfig = {
	/**
	 * Progress update interval as percentage (default: 10%)
	 * Controls how often progress updates are sent during CSV processing
	 */
	progressInterval: getEnvInt('PROGRESS_UPDATE_INTERVAL', 10),

	/**
	 * Chunk size for processing large files in bytes (default: 1MB)
	 */
	chunkSize: getEnvInt('CHUNK_SIZE_BYTES', 1048576),

	/**
	 * Estimated bytes per CSV row for chunk size calculation (default: 500)
	 */
	estimatedBytesPerRow: getEnvInt('ESTIMATED_BYTES_PER_ROW', 500),

	/**
	 * Worker timeout in milliseconds (default: 5 minutes)
	 */
	workerTimeout: getEnvInt('WORKER_TIMEOUT_MS', 300000)
} as const;

/**
 * Performance configuration
 */
export const performanceConfig = {
	/**
	 * UI debounce delay in milliseconds (default: 500ms)
	 * Controls delay for UI updates to prevent excessive re-renders
	 */
	uiDebounceMs: getEnvInt('UI_DEBOUNCE_MS', 500)
} as const;

/**
 * Application configuration
 */
export const appConfig = {
	/**
	 * Node environment
	 */
	nodeEnv: getEnvString('NODE_ENV', 'development'),

	/**
	 * Application port
	 */
	port: getEnvInt('PORT', 3000),

	/**
	 * Debug mode flag
	 */
	debugMode: getEnvBool('DEBUG_MODE', false),

	/**
	 * Enable performance monitoring
	 */
	enablePerformanceMonitoring: getEnvBool('ENABLE_PERFORMANCE_MONITORING', false)
} as const;

/**
 * Complete application configuration
 */
export const config = {
	file: fileConfig,
	processing: processingConfig,
	performance: performanceConfig,
	app: appConfig
} as const;

/**
 * Type-safe configuration access
 */
export type Config = typeof config;

/**
 * Export default configuration
 */
export default config;
