/**
 * CSV Processor Web Worker
 *
 * This Web Worker processes DataStream CSV files in the background,
 * keeping the UI responsive even for very large files (450MB+).
 *
 * Performance Characteristics:
 * - Time Complexity: O(n) - single pass through the file
 * - Space Complexity: O(1) - constant memory usage via accumulator pattern
 * - Target: Process 450MB file in <5 seconds
 *
 * Architecture:
 * - Uses streaming CSV parser (papaparse) to avoid loading entire file into memory
 * - Processes rows incrementally with step callback
 * - Filters and accumulates in a single pass (no intermediate arrays)
 * - Sends progress updates based on processingConfig.progressInterval for UI feedback
 *
 * @module csvProcessor.worker
 */

import Papa from 'papaparse';
import type {
	ProcessingInput,
	ProcessingResult,
	ProgressMessage,
	ResultMessage,
	ErrorMessage,
	ScanResult,
	ScanMessage,
	IndexedFileData,
	IndexMessage,
	TemperatureReading
} from '../types';

// Import calculator functions (they're pure, so safe to use in worker)
import { parseNumericValue, calculateAverage } from '../utils/calculator';

// Import configuration
import { processingConfig } from '../config';

/**
 * Accumulator for tracking processing state with O(1) space complexity
 */
interface ProcessingAccumulator {
	sum: number;
	count: number;
	totalRows: number;
	lastProgressPercent: number;
}

/**
 * AbortController for cancellation support
 */
let abortController: AbortController | null = null;

/**
 * Processes a CSV file and calculates the average temperature for a specific location.
 *
 * This function uses streaming parsing to handle large files efficiently:
 * 1. Reads file in chunks (avoiding full load into memory)
 * 2. Filters rows incrementally (CharacteristicName + MonitoringLocationID)
 * 3. Accumulates sum and count without storing all values
 * 4. Reports progress based on processingConfig.progressInterval
 *
 * @param {ProcessingInput} input - The file and location ID to process
 * @returns {Promise<ProcessingResult>} The processing result
 *
 * @complexity
 * Time: O(n) where n = number of rows in CSV
 * Space: O(1) - only stores accumulator state, not row data
 */
async function processCSV(input: ProcessingInput): Promise<ProcessingResult> {
	const { file, locationId } = input;
	const startTime = performance.now();

	// Initialize accumulator (O(1) space)
	const accumulator: ProcessingAccumulator = {
		sum: 0,
		count: 0,
		totalRows: 0,
		lastProgressPercent: 0
	};

	// Create abort controller for cancellation
	abortController = new AbortController();

	return new Promise((resolve, reject) => {
		let bytesProcessed = 0;
		const totalBytes = file.size;

		// Configure papaparse for streaming with optimal chunk size
		Papa.parse(file, {
			// Streaming configuration
			worker: false, // We're already in a worker, don't spawn another
			chunk: (results, parser) => {
				// Check for cancellation
				if (abortController?.signal.aborted) {
					parser.abort();
					reject(new Error('Processing cancelled'));
					return;
				}

				// Process this chunk of rows
				processChunk(results.data as string[][], accumulator, locationId);

				// Estimate bytes processed (approximate based on rows)
				bytesProcessed += estimateChunkSize(results.data.length);
				const progress = Math.min((bytesProcessed / totalBytes) * 100, 100);

				// Send progress update if we've crossed the progress interval threshold
				if (progress - accumulator.lastProgressPercent >= processingConfig.progressInterval) {
					accumulator.lastProgressPercent =
						Math.floor(progress / processingConfig.progressInterval) *
						processingConfig.progressInterval;
					sendProgress(progress, bytesProcessed, totalBytes);
				}
			},
			complete: () => {
				// Calculate final average
				const average = calculateAverage(accumulator.sum, accumulator.count);
				const processingTimeMs = performance.now() - startTime;

				const result: ProcessingResult = {
					average,
					count: accumulator.count,
					processingTimeMs,
					fileSizeBytes: file.size,
					locationId
				};

				resolve(result);
			},
			error: (error) => {
				reject(new Error(`CSV parsing error: ${error.message}`));
			},
			// Parser configuration
			header: true, // Parse first row as header
			skipEmptyLines: true,
			dynamicTyping: false, // Keep as strings for custom parsing
			// Only parse columns we need (optimization)
			transformHeader: (header: string) => header.trim()
		});
	});
}

/**
 * Scans a CSV file to extract unique MonitoringLocationID values.
 *
 * This function uses streaming parsing to efficiently scan large files:
 * 1. Reads file in chunks (avoiding full load into memory)
 * 2. Extracts unique location IDs using a Set
 * 3. Reports progress based on processingConfig.progressInterval
 * 4. Returns sorted array of location IDs
 *
 * @param {File} file - The CSV file to scan
 * @returns {Promise<ScanResult>} Array of unique location IDs (sorted)
 *
 * @complexity
 * Time: O(n) where n = number of rows in CSV
 * Space: O(m) where m = number of unique location IDs
 *
 * @example
 * const result = await scanForLocationIds(file);
 * // result.locationIds: ['Indian Bay D-IBS', 'OL', 'WL']
 * // result.count: 3
 */
async function scanForLocationIds(file: File): Promise<ScanResult> {
	const startTime = performance.now();
	const locationIds = new Set<string>();
	let lastProgressPercent = 0;

	// Create abort controller for cancellation
	abortController = new AbortController();

	return new Promise((resolve, reject) => {
		let bytesProcessed = 0;
		const totalBytes = file.size;

		Papa.parse(file, {
			worker: false, // We're already in a worker
			header: true,
			skipEmptyLines: true,
			transformHeader: (header: string) => header.trim(),
			step: (results) => {
				// Check for cancellation
				if (abortController?.signal.aborted) {
					reject(new Error('Scan cancelled'));
					return;
				}

				// Extract MonitoringLocationID from this row
				const row = results.data as Record<string, string>;
				const locationId = row['MonitoringLocationID'];

				// Add to set if valid (Set automatically handles duplicates)
				if (locationId && locationId.trim()) {
					locationIds.add(locationId.trim());
				}

				// Estimate progress
				bytesProcessed += processingConfig.estimatedBytesPerRow;
				const progress = Math.min((bytesProcessed / totalBytes) * 100, 100);

				// Send progress update if we've crossed threshold
				if (progress - lastProgressPercent >= processingConfig.progressInterval) {
					lastProgressPercent =
						Math.floor(progress / processingConfig.progressInterval) *
						processingConfig.progressInterval;
					sendScanProgress(progress, bytesProcessed, totalBytes, locationIds.size);
				}
			},
			complete: () => {
				// Convert Set to sorted array
				const sortedLocationIds = Array.from(locationIds).sort();
				const scanTimeMs = performance.now() - startTime;

				const result: ScanResult = {
					locationIds: sortedLocationIds,
					count: sortedLocationIds.length,
					scanTimeMs,
					fileSizeBytes: file.size
				};

				resolve(result);
			},
			error: (error) => {
				reject(new Error(`CSV scan error: ${error.message}`));
			}
		});
	});
}

/**
 * Parses and indexes a CSV file for multi-location caching.
 *
 * This function parses the entire file and creates an index by location ID,
 * allowing subsequent queries for different locations to be answered instantly
 * from cached data instead of re-parsing the file.
 *
 * @param {File} file - The CSV file to parse and index
 * @returns {Promise<IndexedFileData>} Indexed temperature data by location
 *
 * @complexity
 * Time: O(n) where n = number of temperature records in file
 * Space: O(n) - stores all temperature readings in memory
 *
 * @example
 * const indexed = await parseAndIndexFile(file);
 * // indexed.data: Map { 'Indian Bay D-IBS' => [readings...], 'OL' => [...] }
 * // indexed.locationIds: ['Indian Bay D-IBS', 'OL', 'WL']
 * // indexed.totalRecords: 1523
 */
async function parseAndIndexFile(file: File): Promise<IndexedFileData> {
	const startTime = performance.now();

	// Map of location ID to array of temperature readings
	const dataMap = new Map<string, TemperatureReading[]>();
	let lastProgressPercent = 0;
	let totalRecords = 0;

	// Create abort controller for cancellation
	abortController = new AbortController();

	return new Promise((resolve, reject) => {
		let bytesProcessed = 0;
		const totalBytes = file.size;

		Papa.parse(file, {
			worker: false, // We're already in a worker
			header: true,
			skipEmptyLines: true,
			transformHeader: (header: string) => header.trim(),
			step: (results) => {
				// Check for cancellation
				if (abortController?.signal.aborted) {
					reject(new Error('Indexing cancelled'));
					return;
				}

				// Extract fields from this row
				const row = results.data as Record<string, string>;
				const characteristicName = row['CharacteristicName'];
				const resultValue = row['ResultValue'];
				const locationId = row['MonitoringLocationID'];

				// Skip if not a temperature record
				if (!characteristicName || characteristicName.trim() !== 'Temperature, water') {
					return;
				}

				// Skip if missing required fields
				if (!resultValue || !locationId) {
					return;
				}

				// Parse numeric value
				const temperature = parseNumericValue(resultValue);
				if (temperature === null) {
					return;
				}

				const trimmedLocationId = locationId.trim();

				// Create temperature reading
				const reading: TemperatureReading = {
					temperature,
					locationId: trimmedLocationId
				};

				// Add to map (create array if first entry for this location)
				if (!dataMap.has(trimmedLocationId)) {
					dataMap.set(trimmedLocationId, []);
				}
				dataMap.get(trimmedLocationId)!.push(reading);
				totalRecords++;

				// Estimate progress
				bytesProcessed += processingConfig.estimatedBytesPerRow;
				const progress = Math.min((bytesProcessed / totalBytes) * 100, 100);

				// Send progress update if we've crossed threshold
				if (progress - lastProgressPercent >= processingConfig.progressInterval) {
					lastProgressPercent =
						Math.floor(progress / processingConfig.progressInterval) *
						processingConfig.progressInterval;
					sendIndexProgress(progress, bytesProcessed, totalBytes, dataMap.size, totalRecords);
				}
			},
			complete: () => {
				// Extract and sort location IDs
				const locationIds = Array.from(dataMap.keys()).sort();
				const indexTimeMs = performance.now() - startTime;

				const result: IndexedFileData = {
					data: dataMap,
					locationIds,
					totalRecords,
					indexTimeMs,
					fileSizeBytes: file.size
				};

				resolve(result);
			},
			error: (error) => {
				reject(new Error(`CSV indexing error: ${error.message}`));
			}
		});
	});
}

/**
 * Processes a chunk of CSV rows with inline filtering and accumulation.
 *
 * This is the performance-critical function that implements:
 * - Single-pass filtering (CharacteristicName + MonitoringLocationID)
 * - Inline numeric parsing from ResultValue strings
 * - Accumulation without storing intermediate results
 *
 * @param {string[][]} rows - Chunk of CSV rows to process
 * @param {ProcessingAccumulator} acc - The accumulator to update
 * @param {string} targetLocationId - The location ID to filter by
 *
 * @complexity
 * Time: O(m) where m = rows in this chunk
 * Space: O(1) - only updates accumulator in-place
 */
function processChunk(
	rows: string[][],
	acc: ProcessingAccumulator,
	targetLocationId: string
): void {
	for (const row of rows) {
		acc.totalRows++;

		// Skip if not a valid object
		if (typeof row !== 'object') continue;

		// Type assertion for row data
		const record = row as unknown as Record<string, string>;

		// Extract required fields
		const characteristicName = record['CharacteristicName'];
		const resultValue = record['ResultValue'];
		const monitoringLocationId = record['MonitoringLocationID'];

		// Skip if any required field is missing
		if (!characteristicName || !resultValue || !monitoringLocationId) {
			continue;
		}

		// Filter 1: Check if CharacteristicName matches "Temperature, water"
		if (characteristicName.trim() !== 'Temperature, water') {
			continue;
		}

		// Filter 2: Check if MonitoringLocationID matches target
		if (monitoringLocationId.trim() !== targetLocationId.trim()) {
			continue;
		}

		// Parse numeric value from ResultValue string
		const numericValue = parseNumericValue(resultValue);

		// Skip if we couldn't parse a valid number
		if (numericValue === null) {
			continue;
		}

		// Accumulate (O(1) space - no array storage!)
		acc.sum += numericValue;
		acc.count++;
	}
}

/**
 * Estimates the byte size of a chunk based on row count.
 * This is an approximation for progress reporting.
 *
 * @param {number} rowCount - Number of rows in the chunk
 * @returns {number} Estimated bytes
 */
function estimateChunkSize(rowCount: number): number {
	// Use configured estimate for bytes per row
	return rowCount * processingConfig.estimatedBytesPerRow;
}

/**
 * Sends a progress update message to the main thread.
 *
 * @param {number} progress - Progress percentage (0-100)
 * @param {number} bytesProcessed - Bytes processed so far
 * @param {number} totalBytes - Total bytes in file
 */
function sendProgress(progress: number, bytesProcessed: number, totalBytes: number): void {
	const message: ProgressMessage = {
		type: 'progress',
		progress: Math.round(progress),
		bytesProcessed,
		totalBytes,
		message: `Processing... ${Math.round(progress)}%`
	};
	self.postMessage(message);
}

/**
 * Sends a scan progress update message to the main thread.
 *
 * @param {number} progress - Progress percentage (0-100)
 * @param {number} bytesProcessed - Bytes processed so far
 * @param {number} totalBytes - Total bytes in file
 * @param {number} locationsFound - Number of unique locations found so far
 */
function sendScanProgress(
	progress: number,
	bytesProcessed: number,
	totalBytes: number,
	locationsFound: number
): void {
	const message: ProgressMessage = {
		type: 'progress',
		progress: Math.round(progress),
		bytesProcessed,
		totalBytes,
		message: `Scanning for locations... ${Math.round(progress)}% (${locationsFound} found)`
	};
	self.postMessage(message);
}

/**
 * Sends an index progress update message to the main thread.
 *
 * @param {number} progress - Progress percentage (0-100)
 * @param {number} bytesProcessed - Bytes processed so far
 * @param {number} totalBytes - Total bytes in file
 * @param {number} locationsFound - Number of unique locations indexed
 * @param {number} recordsIndexed - Number of temperature records indexed
 */
function sendIndexProgress(
	progress: number,
	bytesProcessed: number,
	totalBytes: number,
	locationsFound: number,
	recordsIndexed: number
): void {
	const message: ProgressMessage = {
		type: 'progress',
		progress: Math.round(progress),
		bytesProcessed,
		totalBytes,
		message: `Indexing file... ${Math.round(progress)}% (${locationsFound} locations, ${recordsIndexed} records)`
	};
	self.postMessage(message);
}

/**
 * Sends a result message to the main thread.
 *
 * @param {ProcessingResult} result - The processing result
 */
function sendResult(result: ProcessingResult): void {
	const message: ResultMessage = {
		type: 'result',
		result
	};
	self.postMessage(message);
}

/**
 * Sends a scan result message to the main thread.
 *
 * @param {ScanResult} result - The scan result
 */
function sendScanResult(result: ScanResult): void {
	const message: ScanMessage = {
		type: 'scan-result',
		result
	};
	self.postMessage(message);
}

/**
 * Sends an index result message to the main thread.
 *
 * Note: The Map in IndexedFileData cannot be directly transferred via postMessage,
 * so we convert it to a plain object with a serializable structure.
 *
 * @param {IndexedFileData} result - The index result
 */
function sendIndexResult(result: IndexedFileData): void {
	// Convert Map to plain object for serialization
	const serializedData: Record<string, TemperatureReading[]> = {};
	result.data.forEach((readings, locationId) => {
		serializedData[locationId] = readings;
	});

	const message: IndexMessage = {
		type: 'index-result',
		result: {
			...result,
			data: new Map(Object.entries(serializedData)) // Reconstruct Map from serialized object
		}
	};
	self.postMessage(message);
}

/**
 * Sends an error message to the main thread.
 *
 * @param {string} error - The error message
 * @param {string} [code] - Optional error code
 */
function sendError(error: string, code?: string): void {
	const message: ErrorMessage = {
		type: 'error',
		error,
		code
	};
	self.postMessage(message);
}

/**
 * Message handler for the Web Worker.
 * Receives messages from the main thread and processes them.
 */
self.onmessage = async (event: MessageEvent) => {
	const { type, payload } = event.data;

	try {
		switch (type) {
			case 'process': {
				const result = await processCSV(payload as ProcessingInput);
				sendResult(result);
				break;
			}

			case 'scan': {
				const scanResult = await scanForLocationIds(payload as File);
				sendScanResult(scanResult);
				break;
			}

			case 'index': {
				const indexResult = await parseAndIndexFile(payload as File);
				sendIndexResult(indexResult);
				break;
			}

			case 'cancel':
				if (abortController) {
					abortController.abort();
				}
				break;

			default:
				sendError(`Unknown message type: ${type}`, 'UNKNOWN_MESSAGE_TYPE');
		}
	} catch (error) {
		if (error instanceof Error) {
			sendError(error.message, 'PROCESSING_ERROR');
		} else {
			sendError('An unknown error occurred', 'UNKNOWN_ERROR');
		}
	}
};

// Export for testing purposes
export { processCSV, scanForLocationIds, parseAndIndexFile, processChunk, estimateChunkSize };
