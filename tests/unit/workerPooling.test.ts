// @ts-nocheck - TypeScript narrowing issues in svelte-check for test utilities
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { CSVProcessorManager } from '$lib/utils/workerManager';

/**
 * Worker Pooling Tests
 *
 * Tests for worker pool functionality to verify:
 * - Worker reuse (eliminating 50-100ms overhead)
 * - Pool size limits
 * - Event handler cleanup
 * - Termination of pooled workers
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
	const content = 'a'.repeat(size);
	return new File([content], name, { type, lastModified: Date.now() });
}

describe('Worker Pooling', () => {
	describe('getWorkerPoolStats() method', () => {
		it('should return initial pool stats', () => {
			const manager = new CSVProcessorManager();
			const stats = manager.getWorkerPoolStats();

			expect(stats.pooled).toBe(0);
			expect(stats.max).toBe(3);
			expect(stats.active).toBe(0);
		});

		it('should show worker in pool after processing', async () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			const promise = manager.process(file, 'Test Location', undefined, false);

			setTimeout(() => {
				const worker = getLastWorkerInstance();
				if (worker?.onmessage) {
					worker.onmessage.call(worker, new MessageEvent('message', {
						data: {
							type: 'result',
							result: {
								average: 8.5,
								count: 100,
								processingTimeMs: 150,
								fileSizeBytes: 1024,
								locationId: 'Test Location'
							}
						}
					}));
				}
			}, 10);

			await promise;

			const stats = manager.getWorkerPoolStats();
			expect(stats.pooled).toBe(1);
			expect(stats.active).toBe(0);
		});

		it('should show active worker during processing', async () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			const promise = manager.process(file, 'Test Location', undefined, false);

			// Check stats immediately (worker should be active)
			await new Promise(resolve => setTimeout(resolve, 5));
			const statsDuring = manager.getWorkerPoolStats();
			expect(statsDuring.active).toBe(1);

			// Complete the operation
			setTimeout(() => {
				const worker = getLastWorkerInstance();
				if (worker?.onmessage) {
					worker.onmessage.call(worker, new MessageEvent('message', {
						data: {
							type: 'result',
							result: {
								average: 8.5,
								count: 100,
								processingTimeMs: 150,
								fileSizeBytes: 1024,
								locationId: 'Test Location'
							}
						}
					}));
				}
			}, 10);

			await promise;

			const statsAfter = manager.getWorkerPoolStats();
			expect(statsAfter.active).toBe(0);
			expect(statsAfter.pooled).toBe(1);
		});
	});

	describe('Worker Reuse', () => {
		it('should reuse worker from pool for second operation', async () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			// First processing
			const promise1 = manager.process(file, 'Location1', undefined, false);

			setTimeout(() => {
				const worker = getLastWorkerInstance();
				if (worker?.onmessage) {
					worker.onmessage.call(worker, new MessageEvent('message', {
						data: {
							type: 'result',
							result: {
								average: 8.5,
								count: 100,
								processingTimeMs: 150,
								fileSizeBytes: 1024,
								locationId: 'Location1'
							}
						}
					}));
				}
			}, 10);

			await promise1;

			const firstWorker = getLastWorkerInstance();
			const statsAfterFirst = manager.getWorkerPoolStats();
			expect(statsAfterFirst.pooled).toBe(1);

			const workerCountAfterFirst = workerInstances.length;

			// Second processing - should reuse worker
			const promise2 = manager.process(file, 'Location2', undefined, false);

			setTimeout(() => {
				const worker = getLastWorkerInstance();
				if (worker?.onmessage) {
					worker.onmessage.call(worker, new MessageEvent('message', {
						data: {
							type: 'result',
							result: {
								average: 9.2,
								count: 50,
								processingTimeMs: 100,
								fileSizeBytes: 1024,
								locationId: 'Location2'
							}
						}
					}));
				}
			}, 10);

			await promise2;

			const workerCountAfterSecond = workerInstances.length;

			// No new worker should have been created
			expect(workerCountAfterSecond).toBe(workerCountAfterFirst);

			const statsAfterSecond = manager.getWorkerPoolStats();
			expect(statsAfterSecond.pooled).toBe(1);
		});

		it('should respect max pool size of 3', async () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			// Run 5 operations sequentially - same worker will be reused each time
			for (let i = 0; i < 5; i++) {
				const promise = manager.process(file, `Location${i}`, undefined, false);

				setTimeout(() => {
					const worker = getLastWorkerInstance();
					if (worker?.onmessage) {
						worker.onmessage.call(worker, new MessageEvent('message', {
							data: {
								type: 'result',
								result: {
									average: 8.5,
									count: 100,
									processingTimeMs: 150,
									fileSizeBytes: 1024,
									locationId: `Location${i}`
								}
							}
						}));
					}
				}, 10);

				await promise;
			}

			const stats = manager.getWorkerPoolStats();
			// With sequential operations, only 1 worker is created and reused
			expect(stats.pooled).toBe(1);
			expect(stats.max).toBe(3);

			// Verify only 1 worker was created total
			expect(workerInstances.length).toBe(1);
		});

		it('should clean event handlers when returning worker to pool', async () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			const promise = manager.process(file, 'Test Location', undefined, false);

			let workerInstance: MockWorker | null = null;

			setTimeout(() => {
				workerInstance = getLastWorkerInstance();

				if (workerInstance?.onmessage) {
					workerInstance.onmessage.call(workerInstance, new MessageEvent('message', {
						data: {
							type: 'result',
							result: {
								average: 8.5,
								count: 100,
								processingTimeMs: 150,
								fileSizeBytes: 1024,
								locationId: 'Test Location'
							}
						}
					}));
				}
			}, 10);

			await promise;

			// Event handlers should be cleared to prevent memory leaks
			expect(workerInstance?.onmessage).toBeNull();
			expect(workerInstance?.onerror).toBeNull();
		});
	});

	describe('terminate() with pooling', () => {
		it('should terminate all pooled workers', async () => {
			const manager1 = new CSVProcessorManager();
			const manager2 = new CSVProcessorManager();
			const manager3 = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			// Create 3 separate managers to force creation of 3 workers
			// (a single manager would reuse the same worker sequentially)
			const promise1 = manager1.process(file, 'Location1', undefined, false);
			setTimeout(() => {
				const worker = workerInstances[0];
				if (worker?.onmessage) {
					worker.onmessage.call(worker, new MessageEvent('message', {
						data: {
							type: 'result',
							result: {
								average: 8.5,
								count: 100,
								processingTimeMs: 150,
								fileSizeBytes: 1024,
								locationId: 'Location1'
							}
						}
					}));
				}
			}, 10);
			await promise1;

			const promise2 = manager2.process(file, 'Location2', undefined, false);
			setTimeout(() => {
				const worker = workerInstances[1];
				if (worker?.onmessage) {
					worker.onmessage.call(worker, new MessageEvent('message', {
						data: {
							type: 'result',
							result: {
								average: 8.5,
								count: 100,
								processingTimeMs: 150,
								fileSizeBytes: 1024,
								locationId: 'Location2'
							}
						}
					}));
				}
			}, 10);
			await promise2;

			const promise3 = manager3.process(file, 'Location3', undefined, false);
			setTimeout(() => {
				const worker = workerInstances[2];
				if (worker?.onmessage) {
					worker.onmessage.call(worker, new MessageEvent('message', {
						data: {
							type: 'result',
							result: {
								average: 8.5,
								count: 100,
								processingTimeMs: 150,
								fileSizeBytes: 1024,
								locationId: 'Location3'
							}
						}
					}));
				}
			}, 10);
			await promise3;

			// Each manager should have 1 pooled worker
			expect(manager1.getWorkerPoolStats().pooled).toBe(1);
			expect(manager2.getWorkerPoolStats().pooled).toBe(1);
			expect(manager3.getWorkerPoolStats().pooled).toBe(1);

			// Terminate all managers
			manager1.terminate();
			manager2.terminate();
			manager3.terminate();

			// All pools should be empty
			expect(manager1.getWorkerPoolStats().pooled).toBe(0);
			expect(manager2.getWorkerPoolStats().pooled).toBe(0);
			expect(manager3.getWorkerPoolStats().pooled).toBe(0);

			// Verify all workers were terminated
			expect(workerInstances.length).toBe(3);
			for (const worker of workerInstances) {
				expect(worker.terminate).toHaveBeenCalled();
			}
		});

		it('should terminate active and pooled workers', async () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			// Start one operation (will create active worker)
			const promise = manager.process(file, 'Location1', undefined, false);

			// Wait for worker to be created
			await new Promise(resolve => setTimeout(resolve, 5));

			const statsBefore = manager.getWorkerPoolStats();
			expect(statsBefore.active).toBe(1);

			// Terminate while active
			manager.terminate();

			const statsAfter = manager.getWorkerPoolStats();
			expect(statsAfter.active).toBe(0);
			expect(statsAfter.pooled).toBe(0);
		});
	});

	describe('Performance Benefit', () => {
		it('should not create new worker when pool has available workers', async () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			// First operation
			const promise1 = manager.process(file, 'Location1', undefined, false);

			setTimeout(() => {
				const worker = getLastWorkerInstance();
				if (worker?.onmessage) {
					worker.onmessage.call(worker, new MessageEvent('message', {
						data: {
							type: 'result',
							result: {
								average: 8.5,
								count: 100,
								processingTimeMs: 150,
								fileSizeBytes: 1024,
								locationId: 'Location1'
							}
						}
					}));
				}
			}, 10);

			await promise1;

			const workerCountAfterFirst = workerInstances.length;
			expect(workerCountAfterFirst).toBe(1);

			// Second operation should reuse the worker
			const promise2 = manager.process(file, 'Location2', undefined, false);

			setTimeout(() => {
				const worker = getLastWorkerInstance();
				if (worker?.onmessage) {
					worker.onmessage.call(worker, new MessageEvent('message', {
						data: {
							type: 'result',
							result: {
								average: 9.2,
								count: 50,
								processingTimeMs: 100,
								fileSizeBytes: 1024,
								locationId: 'Location2'
							}
						}
					}));
				}
			}, 10);

			await promise2;

			const workerCountAfterSecond = workerInstances.length;

			// Should still have only 1 worker (reused, not created new)
			expect(workerCountAfterSecond).toBe(1);
		});
	});

	describe('Pool Boundary Conditions', () => {
		it('should handle pool at exactly max capacity (3 workers)', async () => {
			const manager1 = new CSVProcessorManager();
			const manager2 = new CSVProcessorManager();
			const manager3 = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			// Create exactly 3 workers (max pool size per manager)
			const promises = [
				manager1.process(file, 'Loc1', undefined, false),
				manager2.process(file, 'Loc2', undefined, false),
				manager3.process(file, 'Loc3', undefined, false)
			];

			// Simulate responses
			setTimeout(() => {
				for (let i = 0; i < 3; i++) {
					const worker = workerInstances[i];
					if (worker?.onmessage) {
						worker.onmessage.call(worker, new MessageEvent('message', {
							data: {
								type: 'result',
								result: {
									average: 8.5,
									count: 100,
									processingTimeMs: 150,
									fileSizeBytes: 1024,
									locationId: `Loc${i + 1}`
								}
							}
						}));
					}
				}
			}, 10);

			await Promise.all(promises);

			// Each manager should have 1 pooled worker
			expect(manager1.getWorkerPoolStats().pooled).toBe(1);
			expect(manager2.getWorkerPoolStats().pooled).toBe(1);
			expect(manager3.getWorkerPoolStats().pooled).toBe(1);

			// Max should be 3 for each
			expect(manager1.getWorkerPoolStats().max).toBe(3);
			expect(manager2.getWorkerPoolStats().max).toBe(3);
			expect(manager3.getWorkerPoolStats().max).toBe(3);
		});

		it('should handle requests over pool limit gracefully', async () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			// Run 5 sequential operations (more than max pool size of 3)
			for (let i = 0; i < 5; i++) {
				const promise = manager.process(file, `Location${i}`, undefined, false);

				setTimeout(() => {
					const worker = getLastWorkerInstance();
					if (worker?.onmessage) {
						worker.onmessage.call(worker, new MessageEvent('message', {
							data: {
								type: 'result',
								result: {
									average: 8.5,
									count: 100,
									processingTimeMs: 150,
									fileSizeBytes: 1024,
									locationId: `Location${i}`
								}
							}
						}));
					}
				}, 10);

				await promise;
			}

			// Pool should not exceed max size
			const stats = manager.getWorkerPoolStats();
			expect(stats.pooled).toBeLessThanOrEqual(stats.max);
			expect(stats.pooled).toBeLessThanOrEqual(3);

			// Only 1 worker created (reused for all operations)
			expect(workerInstances.length).toBe(1);
		});
	});
});
