/**
 * Worker Manager
 *
 * This module provides a clean API for communicating with the CSV processor Web Worker.
 * It handles:
 * - Worker initialization and lifecycle
 * - Message passing with type safety
 * - Progress callbacks
 * - Cancellation
 * - Error handling
 * - In-memory file data caching for multi-location processing
 *
 * Usage:
 * ```typescript
 * const manager = new CSVProcessorManager();
 * const result = await manager.process(file, locationId, (progress) => {
 *   console.log(`Progress: ${progress}%`);
 * });
 * ```
 */

import type {
	ProcessingInput,
	ProcessingResult,
	WorkerMessage,
	ScanResult,
	IndexedFileData,
	CacheEntry,
	CacheOptions
} from '$lib/types';
import { calculateAverage } from './calculator';

/**
 * Progress callback function type
 */
export type ProgressCallback = (_progress: number, _bytesProcessed: number, _totalBytes: number) => void;

/**
 * Node in the doubly-linked list for LRU cache.
 * @internal
 */
interface CacheNode {
	key: string;
	entry: CacheEntry;
	prev: CacheNode | null;
	next: CacheNode | null;
}

/**
 * In-memory cache for indexed file data.
 *
 * Implements true LRU cache with O(1) operations using doubly-linked list.
 * Dramatically speeds up multi-location processing by avoiding re-parsing.
 *
 * @class FileDataCache
 */
class FileDataCache {
	private cache: Map<string, CacheNode> = new Map();
	private readonly maxEntries: number;
	private readonly maxMemoryBytes: number;
	private readonly ttlMs: number;
	private currentMemoryUsage: number = 0;

	// Doubly-linked list for LRU tracking
	private head: CacheNode | null = null; // Most recently used
	private tail: CacheNode | null = null; // Least recently used

	/**
	 * Creates a new FileDataCache instance.
	 *
	 * @param {CacheOptions} options - Cache configuration options
	 */
	constructor(options: CacheOptions = {}) {
		this.maxEntries = options.maxEntries ?? 3;
		this.maxMemoryBytes = options.maxMemoryBytes ?? 524288000; // 500MB default
		this.ttlMs = options.ttlMs ?? 1800000; // 30 minutes default
	}

	/**
	 * Generates a cache key from a file.
	 *
	 * @param {File} file - The file to generate a key for
	 * @returns {string} The cache key
	 */
	private getCacheKey(file: File): string {
		return `${file.name}|${file.size}|${file.lastModified}`;
	}

	/**
	 * Estimates memory size of indexed data.
	 *
	 * Uses sampling to calculate actual memory usage more accurately.
	 * Samples a few readings per location to determine average size.
	 *
	 * @param {IndexedFileData} data - The indexed data
	 * @returns {number} Estimated memory size in bytes
	 */
	private estimateMemorySize(data: IndexedFileData): number {
		let totalSize = 0;

		// Sample-based approach for accuracy
		const sampleSize = Math.min(3, data.locationIds.length); // Sample up to 3 locations
		let sampledReadings = 0;
		let sampledBytes = 0;

		// Sample readings from a few locations
		for (let i = 0; i < sampleSize; i++) {
			const locationId = data.locationIds[i];
			const readings = data.data.get(locationId);

			if (readings && readings.length > 0) {
				// Sample up to 5 readings from this location
				const readingSampleSize = Math.min(5, readings.length);

				for (let j = 0; j < readingSampleSize; j++) {
					const reading = readings[j];
					// Calculate size: temperature (8 bytes) + locationId string (2 bytes per char)
					const readingSize = 8 + (reading.locationId.length * 2);
					sampledBytes += readingSize;
					sampledReadings++;
				}
			}
		}

		// Calculate average reading size
		const avgReadingSize = sampledReadings > 0
			? sampledBytes / sampledReadings
			: 28; // Fallback to estimate if no samples

		// Estimate total data size
		const dataSize = Math.ceil(data.totalRecords * avgReadingSize);

		// Add Map overhead: ~50 bytes per location for Map entry
		const mapOverhead = data.locationIds.length * 50;

		// Add array overhead for locationIds: ~20 bytes per string + array overhead
		const locationIdsOverhead = data.locationIds.reduce(
			(sum, id) => sum + (id.length * 2) + 20,
			0
		) + 100; // Array object overhead

		totalSize = dataSize + mapOverhead + locationIdsOverhead;

		return totalSize;
	}

	/**
	 * Moves a node to the head of the list (marks as most recently used).
	 * O(1) operation.
	 *
	 * @param {CacheNode} node - Node to move to head
	 * @private
	 */
	private moveToHead(node: CacheNode): void {
		if (node === this.head) {
			return; // Already at head
		}

		// Remove node from current position
		if (node.prev) {
			node.prev.next = node.next;
		}
		if (node.next) {
			node.next.prev = node.prev;
		}
		if (node === this.tail) {
			this.tail = node.prev;
		}

		// Insert at head
		node.prev = null;
		node.next = this.head;
		if (this.head) {
			this.head.prev = node;
		}
		this.head = node;

		// If this was the only node, it's also the tail
		if (!this.tail) {
			this.tail = node;
		}
	}

	/**
	 * Adds a new node at the head of the list (most recently used).
	 * O(1) operation.
	 *
	 * @param {CacheNode} node - Node to add
	 * @private
	 */
	private addToHead(node: CacheNode): void {
		node.prev = null;
		node.next = this.head;

		if (this.head) {
			this.head.prev = node;
		}
		this.head = node;

		if (!this.tail) {
			this.tail = node;
		}
	}

	/**
	 * Removes a node from the list.
	 * O(1) operation.
	 *
	 * @param {CacheNode} node - Node to remove
	 * @private
	 */
	private removeNode(node: CacheNode): void {
		if (node.prev) {
			node.prev.next = node.next;
		} else {
			this.head = node.next;
		}

		if (node.next) {
			node.next.prev = node.prev;
		} else {
			this.tail = node.prev;
		}
	}

	/**
	 * Removes the tail node (least recently used).
	 * O(1) operation.
	 *
	 * @returns {CacheNode | null} The removed tail node, or null if list is empty
	 * @private
	 */
	private removeTail(): CacheNode | null {
		if (!this.tail) {
			return null;
		}

		const tailNode = this.tail;
		this.removeNode(tailNode);
		return tailNode;
	}

	/**
	 * Evicts entries to make room for new data.
	 *
	 * Uses true LRU strategy with O(1) eviction via doubly-linked list.
	 *
	 * @param {number} requiredBytes - Bytes needed for new entry
	 */
	private evict(requiredBytes: number): void {
		// Evict least recently used entries until we have enough space
		while (
			this.tail &&
			(this.currentMemoryUsage + requiredBytes > this.maxMemoryBytes ||
				this.cache.size >= this.maxEntries)
		) {
			const lruNode = this.removeTail();
			if (lruNode) {
				this.cache.delete(lruNode.key);
				this.currentMemoryUsage -= lruNode.entry.memorySize;
			}
		}
	}

	/**
	 * Removes expired entries based on TTL.
	 */
	private removeExpired(): void {
		const now = Date.now();
		const keysToRemove: string[] = [];

		for (const [key, node] of this.cache.entries()) {
			if (now - node.entry.timestamp > this.ttlMs) {
				keysToRemove.push(key);
			}
		}

		// Remove expired entries
		for (const key of keysToRemove) {
			const node = this.cache.get(key);
			if (node) {
				this.removeNode(node);
				this.cache.delete(key);
				this.currentMemoryUsage -= node.entry.memorySize;
			}
		}
	}

	/**
	 * Gets cached data for a file.
	 *
	 * @param {File} file - The file to look up
	 * @returns {IndexedFileData | null} The cached data or null if not found/expired
	 */
	get(file: File): IndexedFileData | null {
		this.removeExpired();

		const key = this.getCacheKey(file);
		const node = this.cache.get(key);

		if (!node) {
			return null;
		}

		// Check if expired
		if (Date.now() - node.entry.timestamp > this.ttlMs) {
			this.removeNode(node);
			this.cache.delete(key);
			this.currentMemoryUsage -= node.entry.memorySize;
			return null;
		}

		// Move to head (mark as recently used) - O(1) operation
		this.moveToHead(node);

		return node.entry.data;
	}

	/**
	 * Stores indexed data in the cache.
	 *
	 * @param {File} file - The file this data belongs to
	 * @param {IndexedFileData} data - The indexed data to cache
	 */
	set(file: File, data: IndexedFileData): void {
		this.removeExpired();

		const key = this.getCacheKey(file);
		const memorySize = this.estimateMemorySize(data);

		// Check if this entry would exceed memory limit
		if (memorySize > this.maxMemoryBytes) {
			console.warn(
				`Cache entry too large (${memorySize} bytes). Skipping cache.`
			);
			return;
		}

		// Check if key already exists - update it
		const existingNode = this.cache.get(key);
		if (existingNode) {
			// Update existing entry
			this.currentMemoryUsage -= existingNode.entry.memorySize;
			existingNode.entry = {
				key,
				data,
				timestamp: Date.now(),
				file,
				memorySize
			};
			this.currentMemoryUsage += memorySize;
			this.moveToHead(existingNode);
			return;
		}

		// Evict if necessary for new entry
		this.evict(memorySize);

		// Create new cache entry and node
		const entry: CacheEntry = {
			key,
			data,
			timestamp: Date.now(),
			file,
			memorySize
		};

		const node: CacheNode = {
			key,
			entry,
			prev: null,
			next: null
		};

		// Add to cache and list
		this.cache.set(key, node);
		this.addToHead(node);
		this.currentMemoryUsage += memorySize;
	}

	/**
	 * Checks if a file is cached.
	 *
	 * @param {File} file - The file to check
	 * @returns {boolean} True if cached and not expired
	 */
	has(file: File): boolean {
		return this.get(file) !== null;
	}

	/**
	 * Clears all cached data.
	 */
	clear(): void {
		this.cache.clear();
		this.currentMemoryUsage = 0;
		this.head = null;
		this.tail = null;
	}

	/**
	 * Gets current cache statistics.
	 *
	 * @returns {object} Cache stats
	 */
	getStats(): {
		entries: number;
		memoryUsageBytes: number;
		memoryUsageMB: number;
		maxMemoryMB: number;
		utilizationPercent: number;
	} {
		return {
			entries: this.cache.size,
			memoryUsageBytes: this.currentMemoryUsage,
			memoryUsageMB: this.currentMemoryUsage / 1024 / 1024,
			maxMemoryMB: this.maxMemoryBytes / 1024 / 1024,
			utilizationPercent: (this.currentMemoryUsage / this.maxMemoryBytes) * 100
		};
	}
}

/**
 * Manages the CSV processor Web Worker lifecycle and communication.
 *
 * Now includes intelligent caching for multi-location processing
 * and worker pooling for reduced initialization overhead.
 *
 * @class CSVProcessorManager
 */
export class CSVProcessorManager {
	private worker: Worker | null = null;
	private processing = false;
	private scanning = false;
	private indexing = false;
	private cache: FileDataCache;
	private currentFile: File | null = null;
	private workerPool: Worker[] = [];
	private readonly maxWorkers = 3;

	/**
	 * Creates a new CSVProcessorManager instance.
	 *
	 * @param {CacheOptions} cacheOptions - Optional cache configuration
	 */
	constructor(cacheOptions?: CacheOptions) {
		this.cache = new FileDataCache(cacheOptions);
	}

	/**
	 * Gets a worker from the pool or creates a new one.
	 *
	 * @private
	 * @returns {Worker} A worker instance
	 */
	private getWorker(): Worker {
		// Try to reuse a worker from the pool
		const pooledWorker = this.workerPool.pop();
		if (pooledWorker) {
			return pooledWorker;
		}

		// Pool is empty, create a new worker
		return this.createWorker();
	}

	/**
	 * Creates a new Web Worker instance.
	 *
	 * @private
	 * @returns {Worker} A new worker instance
	 */
	private createWorker(): Worker {
		// Note: In SvelteKit, we need to use ?worker suffix for Vite
		return new Worker(
			new URL('../workers/csvProcessor.worker.ts', import.meta.url),
			{ type: 'module' }
		);
	}

	/**
	 * Returns a worker to the pool or terminates it if pool is full.
	 *
	 * @private
	 * @param {Worker} worker - The worker to release
	 */
	private releaseWorker(worker: Worker): void {
		// Clear event handlers to prevent memory leaks
		worker.onmessage = null;
		worker.onerror = null;

		// If pool has space, return the worker for reuse
		if (this.workerPool.length < this.maxWorkers) {
			this.workerPool.push(worker);
		} else {
			// Pool is full, terminate the worker
			worker.terminate();
		}
	}

	/**
	 * Initializes the Web Worker.
	 *
	 * @private
	 */
	private initWorker(): void {
		if (this.worker) {
			return; // Already initialized
		}

		// Get a worker from the pool (or create new one)
		this.worker = this.getWorker();
	}

	/**
	 * Processes a CSV file and calculates the average temperature for a location.
	 *
	 * Automatically uses caching for improved performance:
	 * - First call for a file: Indexes entire file (~4s for 387MB)
	 * - Subsequent calls: Uses cached data (~0.1s)
	 * - Different file: Clears cache and starts over
	 *
	 * @param {File} file - The CSV file to process
	 * @param {string} locationId - The MonitoringLocationID to filter by
	 * @param {ProgressCallback} [onProgress] - Optional callback for progress updates
	 * @param {boolean} [useCache=true] - Whether to use caching (default: true)
	 * @returns {Promise<ProcessingResult>} The processing result
	 * @throws {Error} If processing fails or is cancelled
	 *
	 * @example
	 * const manager = new CSVProcessorManager();
	 * try {
	 *   // First call: indexes file
	 *   const result1 = await manager.process(file, "Indian Bay D-IBS", (progress) => {
	 *     console.log(`Progress: ${progress}%`);
	 *   });
	 *   // Second call: uses cache (much faster!)
	 *   const result2 = await manager.process(file, "OL");
	 * } catch (error) {
	 *   console.error('Processing failed:', error);
	 * }
	 */
	async process(
		file: File,
		locationId: string,
		onProgress?: ProgressCallback,
		useCache = true
	): Promise<ProcessingResult> {
		if (this.processing) {
			throw new Error('Already processing a file. Please wait or cancel the current operation.');
		}

		try {
			// Check if this is a different file than last time
			if (this.currentFile && this.currentFile !== file) {
				// Different file, clear cache
				this.cache.clear();
			}
			this.currentFile = file;

			// Try to use cache if enabled
			if (useCache) {
				const cached = this.cache.get(file);

				if (cached) {
					// Cache hit! Process from cached data synchronously
					const result = this.processFromCache(cached, locationId, file, true);
					return result;
				}

				// Cache miss, need to index the file first
				// indexFile() will manage its own 'indexing' flag
				const indexed = await this.indexFile(file, onProgress);

				// Store in cache for future use
				this.cache.set(file, indexed);

				// Process from newly indexed data (first time, so not from cache)
				const result = this.processFromCache(indexed, locationId, file, false);
				return result;
			}

			// Caching disabled, use traditional streaming approach
			// Only set processing flag for streaming mode
			this.processing = true;
			this.initWorker();

			return new Promise<ProcessingResult>((resolve, reject) => {
				if (!this.worker) {
					this.processing = false;
					reject(new Error('Failed to initialize worker'));
					return;
				}

				// Set up message handler
				const messageHandler = (event: MessageEvent<WorkerMessage>) => {
					const message = event.data;

					switch (message.type) {
						case 'progress':
							if (onProgress) {
								onProgress(message.progress, message.bytesProcessed, message.totalBytes);
							}
							break;

						case 'result':
							this.processing = false;
							this.cleanup();
							resolve(message.result);
							break;

						case 'error':
							this.processing = false;
							this.cleanup();
							reject(new Error(message.error));
							break;
					}
				};

				// Set up error handler
				const errorHandler = (error: ErrorEvent) => {
					this.processing = false;
					this.cleanup();
					reject(new Error(`Worker error: ${error.message}`));
				};

				// Attach handlers
				this.worker.onmessage = messageHandler;
				this.worker.onerror = errorHandler;

				// Send processing request
				const input: ProcessingInput = { file, locationId };
				this.worker.postMessage({ type: 'process', payload: input });
			});
		} catch (error) {
			this.processing = false;
			throw error;
		}
	}

	/**
	 * Scans a CSV file to extract unique MonitoringLocationID values.
	 *
	 * @param {File} file - The CSV file to scan
	 * @param {ProgressCallback} [onProgress] - Optional callback for progress updates
	 * @returns {Promise<ScanResult>} The scan result with array of location IDs
	 * @throws {Error} If scanning fails or is cancelled
	 *
	 * @example
	 * const manager = new CSVProcessorManager();
	 * try {
	 *   const result = await manager.scanLocationIds(file, (progress) => {
	 *     console.log(`Scanning: ${progress}%`);
	 *   });
	 *   console.log(`Found ${result.count} locations:`, result.locationIds);
	 * } catch (error) {
	 *   console.error('Scan failed:', error);
	 * }
	 */
	async scanLocationIds(file: File, onProgress?: ProgressCallback): Promise<ScanResult> {
		if (this.processing || this.scanning) {
			throw new Error('Already processing or scanning a file. Please wait or cancel the current operation.');
		}

		this.initWorker();
		this.scanning = true;

		return new Promise<ScanResult>((resolve, reject) => {
			if (!this.worker) {
				reject(new Error('Failed to initialize worker'));
				return;
			}

			// Set up message handler
			const messageHandler = (event: MessageEvent<WorkerMessage>) => {
				const message = event.data;

				switch (message.type) {
					case 'progress':
						if (onProgress) {
							onProgress(message.progress, message.bytesProcessed, message.totalBytes);
						}
						break;

					case 'scan-result':
						this.scanning = false;
						this.cleanup();
						resolve(message.result);
						break;

					case 'error':
						this.scanning = false;
						this.cleanup();
						reject(new Error(message.error));
						break;
				}
			};

			// Set up error handler
			const errorHandler = (error: ErrorEvent) => {
				this.scanning = false;
				this.cleanup();
				reject(new Error(`Worker error: ${error.message}`));
			};

			// Attach handlers
			this.worker.onmessage = messageHandler;
			this.worker.onerror = errorHandler;

			// Send scan request
			this.worker.postMessage({ type: 'scan', payload: file });
		});
	}

	/**
	 * Parses and indexes a CSV file for caching.
	 *
	 * This enables fast multi-location processing by avoiding file re-parsing.
	 *
	 * @param {File} file - The CSV file to index
	 * @param {ProgressCallback} [onProgress] - Optional callback for progress updates
	 * @returns {Promise<IndexedFileData>} The indexed file data
	 * @throws {Error} If indexing fails
	 * @private
	 */
	private async indexFile(file: File, onProgress?: ProgressCallback): Promise<IndexedFileData> {
		if (this.isBusy() || this.indexing) {
			throw new Error('Already processing, scanning, or indexing a file.');
		}

		this.initWorker();
		this.indexing = true;

		return new Promise<IndexedFileData>((resolve, reject) => {
			if (!this.worker) {
				reject(new Error('Failed to initialize worker'));
				return;
			}

			// Set up message handler
			const messageHandler = (event: MessageEvent<WorkerMessage>) => {
				const message = event.data;

				switch (message.type) {
					case 'progress':
						if (onProgress) {
							onProgress(message.progress, message.bytesProcessed, message.totalBytes);
						}
						break;

					case 'index-result':
						this.indexing = false;
						this.cleanup();
						resolve(message.result);
						break;

					case 'error':
						this.indexing = false;
						this.cleanup();
						// Clear cache on error to prevent partial/corrupt data
						this.cache.clear();
						this.currentFile = null;
						reject(new Error(`Indexing failed: ${message.error}`));
						break;
				}
			};

			// Set up error handler
			const errorHandler = (error: ErrorEvent) => {
				this.indexing = false;
				this.cleanup();
				// Clear cache on worker error to prevent partial/corrupt data
				this.cache.clear();
				this.currentFile = null;
				reject(new Error(`Worker error during indexing: ${error.message}`));
			};

			// Attach handlers
			this.worker.onmessage = messageHandler;
			this.worker.onerror = errorHandler;

			// Send index request
			this.worker.postMessage({ type: 'index', payload: file });
		});
	}

	/**
	 * Processes a location using cached indexed data.
	 *
	 * Much faster than re-parsing the file.
	 *
	 * @param {IndexedFileData} indexed - The cached indexed data
	 * @param {string} locationId - The location ID to process
	 * @param {File} file - The original file (for metadata)
	 * @returns {ProcessingResult} The processing result
	 * @private
	 */
	private processFromCache(
		indexed: IndexedFileData,
		locationId: string,
		file: File,
		wasCached: boolean
	): ProcessingResult {
		const startTime = performance.now();

		// Get readings for this location
		const readings = indexed.data.get(locationId.trim());

		if (!readings || readings.length === 0) {
			// No records found for this location
			return {
				average: null,
				count: 0,
				processingTimeMs: performance.now() - startTime,
				fileSizeBytes: file.size,
				locationId,
				fromCache: wasCached
			};
		}

		// Calculate average from cached readings
		const sum = readings.reduce((acc, reading) => acc + reading.temperature, 0);
		const average = calculateAverage(sum, readings.length);

		return {
			average,
			count: readings.length,
			processingTimeMs: performance.now() - startTime,
			fileSizeBytes: file.size,
			locationId,
			fromCache: wasCached
		};
	}

	/**
	 * Cancels the current processing, scanning, or indexing operation.
	 *
	 * Clears partial cache data to prevent inconsistent state.
	 *
	 * @param {boolean} clearCache - Whether to clear cache on cancel (default: true)
	 * @example
	 * manager.cancel();
	 * manager.cancel(false); // Keep cache
	 */
	cancel(clearCache = true): void {
		if (this.worker && (this.processing || this.scanning || this.indexing)) {
			this.worker.postMessage({ type: 'cancel' });
			this.processing = false;
			this.scanning = false;
			this.indexing = false;
			this.cleanup();

			// Clear cache if indexing was interrupted to prevent partial data
			if (clearCache && this.indexing) {
				this.cache.clear();
				this.currentFile = null;
			}
		}
	}

	/**
	 * Checks if the manager is currently processing a file.
	 *
	 * @returns {boolean} True if processing, false otherwise
	 */
	isProcessing(): boolean {
		return this.processing;
	}

	/**
	 * Checks if the manager is currently scanning a file.
	 *
	 * @returns {boolean} True if scanning, false otherwise
	 */
	isScanning(): boolean {
		return this.scanning;
	}

	/**
	 * Checks if the manager is currently busy (processing, scanning, or indexing).
	 *
	 * @returns {boolean} True if busy, false otherwise
	 */
	isBusy(): boolean {
		return this.processing || this.scanning || this.indexing;
	}

	/**
	 * Terminates the Web Worker and cleans up resources.
	 *
	 * Call this when you're done using the manager.
	 * Optionally clears the cache and worker pool.
	 *
	 * @param {boolean} clearCache - Whether to clear the cache (default: false)
	 * @example
	 * manager.terminate();
	 * manager.terminate(true); // Also clear cache
	 */
	terminate(clearCache = false): void {
		this.cleanup();
		this.processing = false;
		this.scanning = false;
		this.indexing = false;

		// Terminate all pooled workers
		for (const worker of this.workerPool) {
			worker.terminate();
		}
		this.workerPool = [];

		if (clearCache) {
			this.cache.clear();
		}
	}

	/**
	 * Gets cache statistics.
	 *
	 * @returns {object} Cache stats
	 * @example
	 * const stats = manager.getCacheStats();
	 * console.log(`Cache: ${stats.entries} entries, ${stats.memoryUsageMB.toFixed(2)}MB`);
	 */
	getCacheStats() {
		return this.cache.getStats();
	}

	/**
	 * Gets worker pool statistics.
	 *
	 * @returns {object} Worker pool stats
	 * @example
	 * const stats = manager.getWorkerPoolStats();
	 * console.log(`Worker Pool: ${stats.pooled}/${stats.max} workers available`);
	 */
	getWorkerPoolStats() {
		return {
			pooled: this.workerPool.length,
			max: this.maxWorkers,
			active: this.worker ? 1 : 0
		};
	}

	/**
	 * Clears the file data cache.
	 *
	 * @example
	 * manager.clearCache();
	 */
	clearCache(): void {
		this.cache.clear();
	}

	/**
	 * Cleans up worker resources.
	 *
	 * Returns the worker to the pool for reuse instead of terminating.
	 *
	 * @private
	 */
	private cleanup(): void {
		if (this.worker) {
			this.releaseWorker(this.worker);
			this.worker = null;
		}
	}
}

/**
 * Creates a new CSV processor manager instance.
 * This is a convenience function for creating managers with optional cache configuration.
 *
 * @param {CacheOptions} [cacheOptions] - Optional cache configuration
 * @returns {CSVProcessorManager} A new manager instance
 *
 * @example
 * // Default cache settings (500MB, 3 files, 30min TTL)
 * const manager = createCSVProcessorManager();
 *
 * // Custom cache settings
 * const manager2 = createCSVProcessorManager({
 *   maxMemoryBytes: 1073741824, // 1GB
 *   maxEntries: 5,
 *   ttlMs: 3600000 // 1 hour
 * });
 */
export function createCSVProcessorManager(cacheOptions?: CacheOptions): CSVProcessorManager {
	return new CSVProcessorManager(cacheOptions);
}
