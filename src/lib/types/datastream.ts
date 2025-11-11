/**
 * DataStream CSV Processor - Type Definitions
 *
 * This module contains all TypeScript interfaces and types for the DataStream
 * CSV processor application. These types ensure type safety and serve as
 * documentation for data structures used throughout the application.
 */

/**
 * Represents a single record from the DataStream CSV file.
 * Only includes the three fields required for processing.
 *
 * @interface DataStreamRecord
 */
export interface DataStreamRecord {
	/**
	 * The characteristic being measured (e.g., "Temperature, water", "pH", "Dissolved oxygen (DO)")
	 */
	CharacteristicName: string;

	/**
	 * The measured value as a string, which may include units
	 * Examples: "8.3 deg C", "10.7 mg/L", "5.88 None", "Not Detected"
	 */
	ResultValue: string;

	/**
	 * The identifier for the monitoring location where the measurement was taken
	 * Examples: "Indian Bay D-IBS", "Jim's Steady", "Big Bear Lake"
	 */
	MonitoringLocationID: string;
}

/**
 * The result of processing a CSV file
 *
 * @interface ProcessingResult
 */
export interface ProcessingResult {
	/**
	 * The calculated average temperature value (rounded to 2 decimal places)
	 * Will be null if no matching records were found
	 */
	average: number | null;

	/**
	 * The total number of records that matched the filtering criteria
	 */
	count: number;

	/**
	 * The processing time in milliseconds
	 */
	processingTimeMs: number;

	/**
	 * The size of the processed file in bytes
	 */
	fileSizeBytes: number;

	/**
	 * The MonitoringLocationID that was used for filtering
	 */
	locationId: string;

	/**
	 * Whether this result came from cache (true) or fresh processing (false)
	 * Used to distinguish between cached results and actual processing for accurate throughput calculations
	 */
	fromCache?: boolean;
}

/**
 * Progress update message sent from the Web Worker during processing
 *
 * @interface ProgressMessage
 */
export interface ProgressMessage {
	/**
	 * The type of message
	 */
	type: 'progress';

	/**
	 * The current progress as a percentage (0-100)
	 */
	progress: number;

	/**
	 * The number of bytes processed so far
	 */
	bytesProcessed: number;

	/**
	 * The total number of bytes in the file
	 */
	totalBytes: number;

	/**
	 * Optional status message
	 */
	message?: string;
}

/**
 * Result message sent from the Web Worker when processing is complete
 *
 * @interface ResultMessage
 */
export interface ResultMessage {
	/**
	 * The type of message
	 */
	type: 'result';

	/**
	 * The processing result
	 */
	result: ProcessingResult;
}

/**
 * Error message sent from the Web Worker when an error occurs
 *
 * @interface ErrorMessage
 */
export interface ErrorMessage {
	/**
	 * The type of message
	 */
	type: 'error';

	/**
	 * The error message
	 */
	error: string;

	/**
	 * Optional error code
	 */
	code?: string;
}

/**
 * Result of scanning a CSV file for unique location IDs
 *
 * @interface ScanResult
 */
export interface ScanResult {
	/**
	 * Array of unique MonitoringLocationID values found in the file (sorted alphabetically)
	 */
	locationIds: string[];

	/**
	 * The total number of unique location IDs found
	 */
	count: number;

	/**
	 * The scan time in milliseconds
	 */
	scanTimeMs: number;

	/**
	 * The size of the scanned file in bytes
	 */
	fileSizeBytes: number;
}

/**
 * Scan result message sent from the Web Worker when scanning is complete
 *
 * @interface ScanMessage
 */
export interface ScanMessage {
	/**
	 * The type of message
	 */
	type: 'scan-result';

	/**
	 * The scan result
	 */
	result: ScanResult;
}

/**
 * Union type for all possible messages from the Web Worker
 */
export type WorkerMessage = ProgressMessage | ResultMessage | ErrorMessage | ScanMessage | IndexMessage;

/**
 * Input parameters for processing a CSV file
 *
 * @interface ProcessingInput
 */
export interface ProcessingInput {
	/**
	 * The CSV file to process
	 */
	file: File;

	/**
	 * The MonitoringLocationID to filter by
	 */
	locationId: string;
}

/**
 * Validation error details
 *
 * @interface ValidationError
 */
export interface ValidationError {
	/**
	 * The field that failed validation
	 */
	field: string;

	/**
	 * User-friendly error message
	 */
	message: string;

	/**
	 * Error code for programmatic handling
	 */
	code: string;
}

/**
 * File validation result
 *
 * @interface FileValidation
 */
export interface FileValidation {
	/**
	 * Whether the file passed validation
	 */
	valid: boolean;

	/**
	 * List of validation errors (empty if valid)
	 */
	errors: ValidationError[];

	/**
	 * Warning messages (file can still be processed)
	 */
	warnings: string[];
}

/**
 * Configuration options for the CSV processor
 *
 * @interface ProcessorOptions
 */
export interface ProcessorOptions {
	/**
	 * The chunk size for streaming parsing (in bytes)
	 * Default: 1048576 (1MB)
	 */
	chunkSize?: number;

	/**
	 * How often to send progress updates (as a percentage)
	 * Default: 10 (every 10%)
	 */
	progressInterval?: number;

	/**
	 * Whether to validate CSV headers
	 * Default: true
	 */
	validateHeaders?: boolean;
}

/**
 * A single temperature reading record (optimized for caching)
 *
 * @interface TemperatureReading
 */
export interface TemperatureReading {
	/**
	 * The temperature value in Celsius
	 */
	temperature: number;

	/**
	 * The MonitoringLocationID where this reading was taken
	 */
	locationId: string;
}

/**
 * Indexed file data for fast multi-location lookups
 *
 * @interface IndexedFileData
 */
export interface IndexedFileData {
	/**
	 * Map of location ID to array of temperature readings
	 * Key: MonitoringLocationID
	 * Value: Array of temperature readings for that location
	 */
	data: Map<string, TemperatureReading[]>;

	/**
	 * Array of all unique location IDs (sorted alphabetically)
	 */
	locationIds: string[];

	/**
	 * The total number of temperature records indexed
	 */
	totalRecords: number;

	/**
	 * The time taken to parse and index the file (in milliseconds)
	 */
	indexTimeMs: number;

	/**
	 * The size of the file that was indexed (in bytes)
	 */
	fileSizeBytes: number;
}

/**
 * Index result message sent from the Web Worker when indexing is complete
 *
 * @interface IndexMessage
 */
export interface IndexMessage {
	/**
	 * The type of message
	 */
	type: 'index-result';

	/**
	 * The indexed file data
	 */
	result: IndexedFileData;
}

/**
 * Cache entry for storing indexed file data
 *
 * @interface CacheEntry
 */
export interface CacheEntry {
	/**
	 * The cache key (file name + size)
	 */
	key: string;

	/**
	 * The indexed file data
	 */
	data: IndexedFileData;

	/**
	 * Timestamp when this entry was created (in milliseconds)
	 */
	timestamp: number;

	/**
	 * The original file reference
	 */
	file: File;

	/**
	 * Estimated memory size of this cache entry (in bytes)
	 */
	memorySize: number;
}

/**
 * Configuration options for the file data cache
 *
 * @interface CacheOptions
 */
export interface CacheOptions {
	/**
	 * Maximum number of files to cache
	 * Default: 3
	 */
	maxEntries?: number;

	/**
	 * Maximum total memory size for all cache entries (in bytes)
	 * Default: 500MB (524288000 bytes)
	 */
	maxMemoryBytes?: number;

	/**
	 * Time-to-live for cache entries (in milliseconds)
	 * Default: 30 minutes (1800000 ms)
	 */
	ttlMs?: number;
}
