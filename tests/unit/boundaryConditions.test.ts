import { describe, it, expect, beforeEach, vi } from 'vitest';
import { CSVProcessorManager } from '$lib/utils/workerManager';

/**
 * Boundary Conditions Tests
 *
 * Tests edge cases and boundary conditions:
 * - Zero matching records
 * - Minimal file sizes (1-byte)
 * - Empty cache operations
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
	const content = size > 0 ? 'a'.repeat(Math.min(size, 1000)) : '';
	return new File([content], name, { type, lastModified: Date.now() });
}

describe('Boundary Conditions', () => {
	describe('Zero Matching Records', () => {
		it('should handle location with zero matching records', async () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			const promise = manager.process(file, 'Nonexistent Location', undefined, false);

			setTimeout(() => {
				const worker = getLastWorkerInstance();
				if (worker?.onmessage) {
					worker.onmessage.call(
						worker,
						new MessageEvent('message', {
							data: {
								type: 'result',
								result: {
									average: null, // No records
									count: 0,
									processingTimeMs: 100,
									fileSizeBytes: 1024,
									locationId: 'Nonexistent Location'
								}
							}
						})
					);
				}
			}, 10);

			const result = await promise;

			expect(result.average).toBeNull();
			expect(result.count).toBe(0);
			expect(result.locationId).toBe('Nonexistent Location');
		});

		it('should handle cache query with zero matching records', async () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			// Index file with data for Location1 only
			const promise = manager.process(file, 'Location1', undefined, true);

			setTimeout(() => {
				const worker = getLastWorkerInstance();
				if (worker?.onmessage) {
					worker.onmessage.call(
						worker,
						new MessageEvent('message', {
							data: {
								type: 'index-result',
								result: {
									locationIds: ['Location1'],
									data: new Map([['Location1', [{ temperature: 8.5, locationId: 'Location1' }]]]),
									totalRecords: 1
								}
							}
						})
					);
				}
			}, 10);

			await promise;

			// Query for location not in indexed data
			const result = await manager.process(file, 'Location2', undefined, true);

			expect(result.average).toBeNull();
			expect(result.count).toBe(0);
			expect(result.locationId).toBe('Location2');
		});
	});

	describe('Minimal File Size', () => {
		it('should handle 1-byte file', async () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('tiny.csv', 1, 'text/csv');

			// Verify file size
			expect(file.size).toBe(1);

			const promise = manager.process(file, 'Test Location', undefined, false);

			setTimeout(() => {
				const worker = getLastWorkerInstance();
				if (worker?.onmessage) {
					worker.onmessage.call(
						worker,
						new MessageEvent('message', {
							data: {
								type: 'result',
								result: {
									average: null,
									count: 0,
									processingTimeMs: 5,
									fileSizeBytes: 1,
									locationId: 'Test Location'
								}
							}
						})
					);
				}
			}, 10);

			const result = await promise;

			expect(result.fileSizeBytes).toBe(1);
			expect(result.processingTimeMs).toBeGreaterThan(0);
		});

		it('should handle empty file (0 bytes)', async () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('empty.csv', 0, 'text/csv');

			// Verify file size
			expect(file.size).toBe(0);

			const promise = manager.process(file, 'Test Location', undefined, false);

			setTimeout(() => {
				const worker = getLastWorkerInstance();
				if (worker?.onmessage) {
					worker.onmessage.call(
						worker,
						new MessageEvent('message', {
							data: {
								type: 'result',
								result: {
									average: null,
									count: 0,
									processingTimeMs: 1,
									fileSizeBytes: 0,
									locationId: 'Test Location'
								}
							}
						})
					);
				}
			}, 10);

			const result = await promise;

			expect(result.fileSizeBytes).toBe(0);
			expect(result.count).toBe(0);
		});
	});

	describe('Empty Cache Operations', () => {
		it('should handle operations on empty cache', () => {
			const manager = new CSVProcessorManager();

			// Get stats from empty cache
			const stats = manager.getCacheStats();

			expect(stats.entries).toBe(0);
			expect(stats.memoryUsageBytes).toBe(0);
			expect(stats.memoryUsageMB).toBe(0);
		});

		it('should handle clearCache on empty cache', () => {
			const manager = new CSVProcessorManager();

			// Clear empty cache (should not throw)
			expect(() => manager.clearCache()).not.toThrow();

			const stats = manager.getCacheStats();
			expect(stats.entries).toBe(0);
		});

		it('should handle terminate with empty cache', () => {
			const manager = new CSVProcessorManager();

			// Terminate with empty cache (should not throw)
			expect(() => manager.terminate(true)).not.toThrow();

			const stats = manager.getCacheStats();
			expect(stats.entries).toBe(0);
		});
	});
});
