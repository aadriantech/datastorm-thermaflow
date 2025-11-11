import { describe, it, expect, beforeEach, vi } from 'vitest';
import { CSVProcessorManager } from '$lib/utils/workerManager';

/**
 * Cache + Worker Pool Integration Tests
 *
 * Tests for interaction between caching system and worker pooling:
 * - Cache hit eliminates worker processing
 * - Cache miss triggers indexed processing + pool
 * - Index operation followed by pooled query
 * - Terminate cleans both cache and pool
 * - Stats accuracy with both systems active
 */

// Mock Worker
class MockWorker {
	onmessage: ((event: MessageEvent) => void) | null = null;
	onerror: ((event: ErrorEvent) => void) | null = null;
	postMessage = vi.fn();
	terminate = vi.fn();
}

let workerInstances: MockWorker[] = [];

// Setup mock Worker globally
beforeEach(() => {
	workerInstances = [];

	// @ts-expect-error - Mocking Worker
	globalThis.Worker = class {
		onmessage: ((event: MessageEvent) => void) | null = null;
		onerror: ((event: ErrorEvent) => void) | null = null;
		postMessage = vi.fn();
		terminate = vi.fn();

		constructor() {
			const instance = new MockWorker();
			workerInstances.push(instance);
			return instance;
		}
	};
});

// Helper to get last created worker
function getLastWorkerInstance(): MockWorker {
	return workerInstances[workerInstances.length - 1];
}

// Helper to create mock file
function createMockFile(name: string, size: number, type = 'text/csv'): File {
	const content = 'a'.repeat(Math.min(size, 1000)); // Limit actual content
	return new File([content], name, { type, lastModified: Date.now() });
}

// Helper to simulate indexed result
function simulateIndexResult(worker: MockWorker, locationId: string) {
	if (worker?.onmessage) {
		worker.onmessage.call(
			worker,
			new MessageEvent('message', {
				data: {
					type: 'index-result',
					result: {
						locationIds: [locationId, 'Other Location'],
						data: new Map([
							[
								locationId,
								[
									{ temperature: 8.5, locationId },
									{ temperature: 9.0, locationId }
								]
							],
							[
								'Other Location',
								[
									{ temperature: 7.5, locationId: 'Other Location' },
									{ temperature: 8.0, locationId: 'Other Location' }
								]
							]
						]),
						totalRecords: 4
					}
				}
			})
		);
	}
}

describe('Cache + Worker Pool Integration', () => {
	describe('Cache hit eliminates worker processing', () => {
		it('should use cached data without creating new worker on second call', async () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			// First call - should index and cache
			const promise1 = manager.process(file, 'Test Location', undefined, true);

			setTimeout(() => {
				const worker = getLastWorkerInstance();
				simulateIndexResult(worker, 'Test Location');
			}, 10);

			await promise1;

			const workerCountAfterFirst = workerInstances.length;
			expect(workerCountAfterFirst).toBe(1);

			// Second call - should use cache, no new worker
			const promise2 = manager.process(file, 'Other Location', undefined, true);

			// No need to simulate worker response - should hit cache
			const result2 = await promise2;

			const workerCountAfterSecond = workerInstances.length;

			// No new worker should have been created
			expect(workerCountAfterSecond).toBe(workerCountAfterFirst);

			// Result should be from cached data
			expect(result2.average).toBe(7.75); // (7.5 + 8.0) / 2
			expect(result2.count).toBe(2);
		});

		it('should show instant processing time for cached queries', async () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			// First call - index file
			const promise1 = manager.process(file, 'Test Location', undefined, true);

			setTimeout(() => {
				const worker = getLastWorkerInstance();
				simulateIndexResult(worker, 'Test Location');
			}, 10);

			const result1 = await promise1;
			const firstProcessingTime = result1.processingTimeMs;

			// Second call - cache hit
			const startTime = Date.now();
			const result2 = await manager.process(file, 'Other Location', undefined, true);
			const endTime = Date.now();

			const actualTime = endTime - startTime;

			// Cache hit should be nearly instant (<50ms)
			expect(actualTime).toBeLessThan(50);

			// Verify it's using cached data
			expect(result2.locationId).toBe('Other Location');
		});
	});

	describe('Cache miss triggers indexed processing + pool', () => {
		it('should index file on cache miss and return worker to pool', async () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			// First call - cache miss, should index
			const promise = manager.process(file, 'Test Location', undefined, true);

			setTimeout(() => {
				const worker = getLastWorkerInstance();
				simulateIndexResult(worker, 'Test Location');
			}, 10);

			await promise;

			// Worker should be in pool
			const poolStats = manager.getWorkerPoolStats();
			expect(poolStats.pooled).toBe(1);
			expect(poolStats.active).toBe(0);

			// Cache should have entry
			const cacheStats = manager.getCacheStats();
			expect(cacheStats.entries).toBe(1);
		});

		it('should reuse pooled worker for cache-based query', async () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			// First call - index and pool worker
			const promise1 = manager.process(file, 'Test Location', undefined, true);

			setTimeout(() => {
				const worker = getLastWorkerInstance();
				simulateIndexResult(worker, 'Test Location');
			}, 10);

			await promise1;

			const workerCountAfterIndex = workerInstances.length;
			const poolStatsAfterIndex = manager.getWorkerPoolStats();
			expect(poolStatsAfterIndex.pooled).toBe(1);

			// Second call - cache hit (doesn't need worker at all)
			await manager.process(file, 'Other Location', undefined, true);

			// No new workers created
			expect(workerInstances.length).toBe(workerCountAfterIndex);

			// Pool stats unchanged (worker still pooled, never needed)
			const poolStatsAfterCache = manager.getWorkerPoolStats();
			expect(poolStatsAfterCache.pooled).toBe(1);
		});
	});

	describe('Index operation followed by pooled query', () => {
		it('should index file then use cache for different location queries', async () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			// Index for Location1
			const promise1 = manager.process(file, 'Test Location', undefined, true);

			setTimeout(() => {
				const worker = getLastWorkerInstance();
				simulateIndexResult(worker, 'Test Location');
			}, 10);

			const result1 = await promise1;
			expect(result1.average).toBe(8.75); // (8.5 + 9.0) / 2
			expect(result1.count).toBe(2);

			// Query for Location2 - should use cached index
			const result2 = await manager.process(file, 'Other Location', undefined, true);
			expect(result2.average).toBe(7.75); // (7.5 + 8.0) / 2
			expect(result2.count).toBe(2);

			// Only one worker should have been created
			expect(workerInstances.length).toBe(1);

			// Worker should still be pooled
			const poolStats = manager.getWorkerPoolStats();
			expect(poolStats.pooled).toBe(1);
		});

		it('should handle multiple location queries on same cached file', async () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			// Index file
			const promise1 = manager.process(file, 'Test Location', undefined, true);

			setTimeout(() => {
				const worker = getLastWorkerInstance();
				simulateIndexResult(worker, 'Test Location');
			}, 10);

			await promise1;

			// Query multiple locations from cache
			const result2 = await manager.process(file, 'Other Location', undefined, true);
			const result3 = await manager.process(file, 'Test Location', undefined, true);
			const result4 = await manager.process(file, 'Other Location', undefined, true);

			// All should return valid results
			expect(result2.count).toBeGreaterThan(0);
			expect(result3.count).toBeGreaterThan(0);
			expect(result4.count).toBeGreaterThan(0);

			// Only one worker created
			expect(workerInstances.length).toBe(1);

			// Cache should have one entry
			const cacheStats = manager.getCacheStats();
			expect(cacheStats.entries).toBe(1);
		});
	});

	describe('Terminate cleans both cache and pool', () => {
		it('should clear cache and terminate pooled workers', async () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			// Create cached entry + pooled worker
			const promise = manager.process(file, 'Test Location', undefined, true);

			setTimeout(() => {
				const worker = getLastWorkerInstance();
				simulateIndexResult(worker, 'Test Location');
			}, 10);

			await promise;

			// Verify both systems have data
			const cacheStatsBefore = manager.getCacheStats();
			const poolStatsBefore = manager.getWorkerPoolStats();
			expect(cacheStatsBefore.entries).toBe(1);
			expect(poolStatsBefore.pooled).toBe(1);

			// Terminate with clearCache flag
			manager.terminate(true); // Clear cache as well

			// Both should be cleaned
			const cacheStatsAfter = manager.getCacheStats();
			const poolStatsAfter = manager.getWorkerPoolStats();
			expect(cacheStatsAfter.entries).toBe(0);
			expect(poolStatsAfter.pooled).toBe(0);
			expect(poolStatsAfter.active).toBe(0);

			// Worker should have been terminated
			const worker = getLastWorkerInstance();
			expect(worker.terminate).toHaveBeenCalled();
		});

		it('should handle terminate with multiple cached files and pooled workers', async () => {
			const manager1 = new CSVProcessorManager();
			const manager2 = new CSVProcessorManager();

			const file1 = createMockFile('test1.csv', 1024, 'text/csv');
			const file2 = createMockFile('test2.csv', 2048, 'text/csv');

			// Process file1
			const promise1 = manager1.process(file1, 'Loc1', undefined, true);
			setTimeout(() => {
				const worker = workerInstances[0];
				simulateIndexResult(worker, 'Loc1');
			}, 10);
			await promise1;

			// Process file2
			const promise2 = manager2.process(file2, 'Loc2', undefined, true);
			setTimeout(() => {
				const worker = workerInstances[1];
				simulateIndexResult(worker, 'Loc2');
			}, 10);
			await promise2;

			// Each manager has 1 cache entry + 1 pooled worker
			expect(manager1.getCacheStats().entries).toBe(1);
			expect(manager1.getWorkerPoolStats().pooled).toBe(1);
			expect(manager2.getCacheStats().entries).toBe(1);
			expect(manager2.getWorkerPoolStats().pooled).toBe(1);

			// Terminate both with clearCache flag
			manager1.terminate(true);
			manager2.terminate(true);

			// All cleaned
			expect(manager1.getCacheStats().entries).toBe(0);
			expect(manager1.getWorkerPoolStats().pooled).toBe(0);
			expect(manager2.getCacheStats().entries).toBe(0);
			expect(manager2.getWorkerPoolStats().pooled).toBe(0);
		});
	});

	describe('Stats accuracy with both systems active', () => {
		it('should show correct cache and pool stats simultaneously', async () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			// Initial state - both empty
			const initialCacheStats = manager.getCacheStats();
			const initialPoolStats = manager.getWorkerPoolStats();
			expect(initialCacheStats.entries).toBe(0);
			expect(initialPoolStats.pooled).toBe(0);
			expect(initialPoolStats.active).toBe(0);

			// Process file - creates cache entry + pools worker
			const promise = manager.process(file, 'Test Location', undefined, true);

			// Check stats during processing
			await new Promise((resolve) => setTimeout(resolve, 5));
			const duringPoolStats = manager.getWorkerPoolStats();
			expect(duringPoolStats.active).toBe(1); // Worker active during indexing

			setTimeout(() => {
				const worker = getLastWorkerInstance();
				simulateIndexResult(worker, 'Test Location');
			}, 10);

			await promise;

			// After processing - cache filled, worker pooled
			const afterCacheStats = manager.getCacheStats();
			const afterPoolStats = manager.getWorkerPoolStats();
			expect(afterCacheStats.entries).toBe(1);
			expect(afterCacheStats.memoryUsageMB).toBeGreaterThan(0);
			expect(afterPoolStats.pooled).toBe(1);
			expect(afterPoolStats.active).toBe(0);
			expect(afterPoolStats.max).toBe(3);
		});

		it('should update stats correctly across multiple operations', async () => {
			const manager = new CSVProcessorManager();
			const file1 = createMockFile('test1.csv', 1024, 'text/csv');
			const file2 = createMockFile('test2.csv', 2048, 'text/csv');

			// Process first file
			const promise1 = manager.process(file1, 'Loc1', undefined, true);
			setTimeout(() => {
				const worker = getLastWorkerInstance();
				simulateIndexResult(worker, 'Loc1');
			}, 10);
			await promise1;

			const afterFirst = manager.getCacheStats();
			expect(afterFirst.entries).toBe(1);

			// Process second file (different file clears cache)
			const promise2 = manager.process(file2, 'Loc2', undefined, true);
			setTimeout(() => {
				const worker = getLastWorkerInstance();
				simulateIndexResult(worker, 'Loc2');
			}, 10);
			await promise2;

			// Cache should have 1 entry (file2, file1 was cleared)
			const afterSecond = manager.getCacheStats();
			expect(afterSecond.entries).toBe(1);

			// Pool should have 1 worker (reused)
			const poolStats = manager.getWorkerPoolStats();
			expect(poolStats.pooled).toBe(1);

			// Only one worker created (reused for second file)
			expect(workerInstances.length).toBe(1);
		});

		it('should show cache hit rate improves with multiple queries', async () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			// First query - cache miss
			const promise1 = manager.process(file, 'Loc1', undefined, true);
			setTimeout(() => {
				const worker = getLastWorkerInstance();
				simulateIndexResult(worker, 'Loc1');
			}, 10);
			await promise1;

			const stats1 = manager.getCacheStats();
			expect(stats1.entries).toBe(1);

			// Second query - cache hit
			await manager.process(file, 'Loc2', undefined, true);

			// Third query - cache hit
			await manager.process(file, 'Loc1', undefined, true);

			// Fourth query - cache hit
			await manager.process(file, 'Loc2', undefined, true);

			// Still only 1 cache entry
			const stats2 = manager.getCacheStats();
			expect(stats2.entries).toBe(1);

			// Still only 1 worker (never needed after initial index)
			expect(workerInstances.length).toBe(1);

			// Pool stats unchanged
			const poolStats = manager.getWorkerPoolStats();
			expect(poolStats.pooled).toBe(1);
		});
	});
});
