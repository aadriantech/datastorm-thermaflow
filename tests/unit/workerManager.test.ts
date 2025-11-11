// @ts-nocheck - TypeScript narrowing issues in svelte-check for test utilities
/**
 * Worker Manager Tests
 *
 * Comprehensive test suite for CSVProcessorManager
 * Tests worker lifecycle, message passing, error handling, and cleanup
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { CSVProcessorManager, createCSVProcessorManager } from '$lib/utils/workerManager';
import { setupWorkerMock, cleanupWorkerMock, MockWorker, getLastWorkerInstance } from '../helpers/workerMock';
import type { ProcessingResult, ScanResult } from '$lib/types';

// Helper to create mock files
function createMockFile(name: string, size: number, type: string): File {
	const actualSize = Math.min(size, 1000);
	const blob = new Blob(['x'.repeat(actualSize)], { type });
	const file = new File([blob], name, { type });

	Object.defineProperty(file, 'size', {
		value: size,
		writable: false
	});

	return file;
}

describe('CSVProcessorManager', () => {
	beforeEach(() => {
		setupWorkerMock();
	});

	afterEach(() => {
		cleanupWorkerMock();
	});

	describe('Construction and Initialization', () => {
		it('should create a new instance', () => {
			const manager = new CSVProcessorManager();
			expect(manager).toBeInstanceOf(CSVProcessorManager);
		});

		it('should not be processing initially', () => {
			const manager = new CSVProcessorManager();
			expect(manager.isProcessing()).toBe(false);
		});

		it('should initialize worker only once', () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			// Call process twice - should use same worker
			const promise1 = manager.process(file, 'Location1', undefined, false);

			// Should throw because already processing
			expect(() => manager.process(file, 'Location2', undefined, false)).rejects.toThrow();
		});
	});

	describe('process() method', () => {
		it('should process file and return result', async () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			const mockResult: ProcessingResult = {
				average: 8.5,
				count: 100,
				processingTimeMs: 150,
				fileSizeBytes: 1024,
				locationId: 'Test Location'
			};

			// Start processing
			const promise = manager.process(file, 'Test Location', undefined, false);

			// Simulate worker response
			setTimeout(() => {
				const worker = getLastWorkerInstance();
				if (worker?.onmessage) {
					worker.onmessage.call(worker, new MessageEvent('message', {
						data: { type: 'result', result: mockResult }
					}));
				}
			}, 10);

			const result = await promise;

			expect(result).toEqual(mockResult);
			expect(manager.isProcessing()).toBe(false);
		});

		it('should set processing flag during operation', () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			expect(manager.isProcessing()).toBe(false);

			manager.process(file, 'Test Location', undefined, false);

			expect(manager.isProcessing()).toBe(true);
		});

		it('should reject if already processing', async () => {
			const manager = new CSVProcessorManager();
			const file1 = createMockFile('test1.csv', 1024, 'text/csv');
			const file2 = createMockFile('test2.csv', 2048, 'text/csv');

			// Start first process
			const promise1 = manager.process(file1, 'Location1', undefined, false);

			// Try to start second process
			await expect(manager.process(file2, 'Location2', undefined, false)).rejects.toThrow(
				'Already processing a file'
			);
		});

		it('should reject if worker initialization fails', async () => {
			// Mock Worker constructor to throw error
			const originalWorker = (global as any).Worker;
			(global as any).Worker = function() {
				throw new Error('Worker initialization failed');
			};

			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			await expect(manager.process(file, 'Test Location', undefined, false)).rejects.toThrow();

			// Restore
			(global as any).Worker = originalWorker;
		});

		it('should invoke progress callback during processing', async () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 10240, 'text/csv');

			const progressUpdates: number[] = [];
			const progressCallback = vi.fn((progress: number) => {
				progressUpdates.push(progress);
			});

			const promise = manager.process(file, 'Test Location', progressCallback, false);

			// Simulate multiple progress updates
			setTimeout(() => {
				const worker = getLastWorkerInstance();
				if (worker?.onmessage) {
					worker.onmessage.call(worker, new MessageEvent('message', {
						data: { type: 'progress', progress: 25, bytesProcessed: 2560, totalBytes: 10240 }
					}));
					worker.onmessage.call(worker, new MessageEvent('message', {
						data: { type: 'progress', progress: 50, bytesProcessed: 5120, totalBytes: 10240 }
					}));
					worker.onmessage.call(worker, new MessageEvent('message', {
						data: { type: 'progress', progress: 75, bytesProcessed: 7680, totalBytes: 10240 }
					}));

					// Send final result
					worker.onmessage.call(worker, new MessageEvent('message', {
						data: {
							type: 'result',
							result: {
								average: 8.5,
								count: 100,
								processingTimeMs: 150,
								fileSizeBytes: 10240,
								locationId: 'Test Location'
							}
						}
					}));
				}
			}, 10);

			await promise;

			expect(progressCallback).toHaveBeenCalledTimes(3);
			expect(progressUpdates).toEqual([25, 50, 75]);
		});

		it('should pass bytesProcessed and totalBytes to progress callback', async () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 10240, 'text/csv');

			const progressCallback = vi.fn();

			const promise = manager.process(file, 'Test Location', progressCallback, false);

			setTimeout(() => {
				const worker = getLastWorkerInstance();
				if (worker?.onmessage) {
					worker.onmessage.call(worker, new MessageEvent('message', {
						data: { type: 'progress', progress: 50, bytesProcessed: 5120, totalBytes: 10240 }
					}));

					worker.onmessage.call(worker, new MessageEvent('message', {
						data: {
							type: 'result',
							result: {
								average: 8.5,
								count: 100,
								processingTimeMs: 150,
								fileSizeBytes: 10240,
								locationId: 'Test Location'
							}
						}
					}));
				}
			}, 10);

			await promise;

			expect(progressCallback).toHaveBeenCalledWith(50, 5120, 10240);
		});

		it('should work without progress callback', async () => {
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

			const result = await promise;
			expect(result.average).toBe(8.5);
		});
	});

	describe('Error Handling', () => {
		it('should reject on worker error message', async () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			const promise = manager.process(file, 'Test Location', undefined, false);

			setTimeout(() => {
				const worker = getLastWorkerInstance();
				if (worker?.onmessage) {
					worker.onmessage.call(worker, new MessageEvent('message', {
						data: { type: 'error', error: 'CSV parsing failed' }
					}));
				}
			}, 10);

			await expect(promise).rejects.toThrow('CSV parsing failed');
			expect(manager.isProcessing()).toBe(false);
		});

		it('should reject on worker error event', async () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			const promise = manager.process(file, 'Test Location', undefined, false);

			setTimeout(() => {
				const worker = getLastWorkerInstance();
				if (worker?.onerror) {
					worker.onerror.call(worker, new ErrorEvent('error', {
						message: 'Worker crashed'
					}));
				}
			}, 10);

			await expect(promise).rejects.toThrow('Worker error: Worker crashed');
			expect(manager.isProcessing()).toBe(false);
		});

		it('should cleanup worker on error', async () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			const promise = manager.process(file, 'Test Location', undefined, false);

			setTimeout(() => {
				const worker = getLastWorkerInstance();
				if (worker?.onmessage) {
					worker.onmessage.call(worker, new MessageEvent('message', {
						data: { type: 'error', error: 'Processing failed' }
					}));
				}
			}, 10);

			await expect(promise).rejects.toThrow();

			// Worker should be cleaned up
			expect(manager.isProcessing()).toBe(false);
		});
	});

	describe('cancel() method', () => {
		it('should cancel active processing', () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			manager.process(file, 'Test Location', undefined, false);
			expect(manager.isProcessing()).toBe(true);

			manager.cancel();
			expect(manager.isProcessing()).toBe(false);
		});

		it('should send cancel message to worker', () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			const postMessageSpy = vi.fn();

			manager.process(file, 'Test Location', undefined, false);

			// Spy on worker postMessage
			const worker = getLastWorkerInstance();
			worker.postMessage = postMessageSpy;

			manager.cancel();

			expect(postMessageSpy).toHaveBeenCalledWith({ type: 'cancel' });
		});

		it('should do nothing if not processing', () => {
			const manager = new CSVProcessorManager();

			expect(() => manager.cancel()).not.toThrow();
			expect(manager.isProcessing()).toBe(false);
		});

		it('should cleanup worker resources', () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			manager.process(file, 'Test Location', undefined, false);
			manager.cancel();

			// After cancel, should be able to process again
			expect(() => manager.process(file, 'Test Location', undefined, false)).not.toThrow();
		});
	});

	describe('isProcessing() method', () => {
		it('should return false initially', () => {
			const manager = new CSVProcessorManager();
			expect(manager.isProcessing()).toBe(false);
		});

		it('should return true during processing', () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			manager.process(file, 'Test Location', undefined, false);
			expect(manager.isProcessing()).toBe(true);
		});

		it('should return false after completion', async () => {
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
			expect(manager.isProcessing()).toBe(false);
		});

		it('should return false after cancellation', () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			manager.process(file, 'Test Location', undefined, false);
			manager.cancel();

			expect(manager.isProcessing()).toBe(false);
		});
	});

	describe('terminate() method', () => {
		it('should cleanup worker', () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			manager.process(file, 'Test Location', undefined, false);
			manager.terminate();

			expect(manager.isProcessing()).toBe(false);
		});

		it('should set processing flag to false', () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			manager.process(file, 'Test Location', undefined, false);
			expect(manager.isProcessing()).toBe(true);

			manager.terminate();
			expect(manager.isProcessing()).toBe(false);
		});

		it('should do nothing if no worker exists', () => {
			const manager = new CSVProcessorManager();
			expect(() => manager.terminate()).not.toThrow();
		});
	});

	describe('Worker Lifecycle', () => {
		it('should reuse worker for multiple operations (sequential)', async () => {
			const manager = new CSVProcessorManager();
			const file1 = createMockFile('test1.csv', 1024, 'text/csv');
			const file2 = createMockFile('test2.csv', 2048, 'text/csv');

			// First process
			const promise1 = manager.process(file1, 'Location1', undefined, false);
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

			// Second process (should create new worker after cleanup)
			const promise2 = manager.process(file2, 'Location2', undefined, false);
			setTimeout(() => {
				const worker = getLastWorkerInstance();
				if (worker?.onmessage) {
					worker.onmessage.call(worker, new MessageEvent('message', {
						data: {
							type: 'result',
							result: {
								average: 9.2,
								count: 200,
								processingTimeMs: 250,
								fileSizeBytes: 2048,
								locationId: 'Location2'
							}
						}
					}));
				}
			}, 10);
			const result2 = await promise2;

			expect(result2.locationId).toBe('Location2');
		});

		it('should cleanup worker after successful processing', async () => {
			const manager = new CSVProcessorManager();
			const file = createMockFile('test.csv', 1024, 'text/csv');

			const promise = manager.process(file, 'Test Location', undefined, false);

			let workerInstance: Worker | null = null;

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

			// With worker pooling, the worker should have handlers cleared (not terminated)
			expect(workerInstance?.onmessage).toBeNull();
			expect(workerInstance?.onerror).toBeNull();

			// Worker should be returned to pool (not terminated)
			const poolStats = manager.getWorkerPoolStats();
			expect(poolStats.pooled).toBe(1);
		});
	});

	describe('createCSVProcessorManager() factory function', () => {
		it('should create a new CSVProcessorManager instance', () => {
			const manager = createCSVProcessorManager();
			expect(manager).toBeInstanceOf(CSVProcessorManager);
		});

		it('should create independent instances', () => {
			const manager1 = createCSVProcessorManager();
			const manager2 = createCSVProcessorManager();

			expect(manager1).not.toBe(manager2);
		});

		it('should create functional managers', async () => {
			const manager = createCSVProcessorManager();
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

			const result = await promise;
			expect(result.average).toBe(8.5);
		});
	});

	describe('scanLocationIds() method', () => {
		describe('Basic Functionality', () => {
			it('should scan file and return location IDs', async () => {
				const manager = new CSVProcessorManager();
				const file = createMockFile('test.csv', 10240, 'text/csv');

				const mockScanResult: ScanResult = {
					locationIds: ['Location A', 'Location B', 'Location C'],
					count: 3,
					scanTimeMs: 100,
					fileSizeBytes: 10240
				};

				const promise = manager.scanLocationIds(file);

				setTimeout(() => {
					const worker = getLastWorkerInstance();
					if (worker?.onmessage) {
						worker.onmessage.call(worker, new MessageEvent('message', {
							data: { type: 'scan-result', result: mockScanResult }
						}));
					}
				}, 10);

				const result = await promise;

				expect(result).toEqual(mockScanResult);
				expect(result.locationIds).toHaveLength(3);
				expect(result.count).toBe(3);
			});

			it('should return sorted location IDs', async () => {
				const manager = new CSVProcessorManager();
				const file = createMockFile('test.csv', 5120, 'text/csv');

				const mockScanResult: ScanResult = {
					locationIds: ['A-Site', 'B-Site', 'C-Site', 'D-Site'],
					count: 4,
					scanTimeMs: 50,
					fileSizeBytes: 5120
				};

				const promise = manager.scanLocationIds(file);

				setTimeout(() => {
					const worker = getLastWorkerInstance();
					if (worker?.onmessage) {
						worker.onmessage.call(worker, new MessageEvent('message', {
							data: { type: 'scan-result', result: mockScanResult }
						}));
					}
				}, 10);

				const result = await promise;

				expect(result.locationIds).toEqual(['A-Site', 'B-Site', 'C-Site', 'D-Site']);
			});

			it('should handle empty location list', async () => {
				const manager = new CSVProcessorManager();
				const file = createMockFile('empty.csv', 1024, 'text/csv');

				const mockScanResult: ScanResult = {
					locationIds: [],
					count: 0,
					scanTimeMs: 25,
					fileSizeBytes: 1024
				};

				const promise = manager.scanLocationIds(file);

				setTimeout(() => {
					const worker = getLastWorkerInstance();
					if (worker?.onmessage) {
						worker.onmessage.call(worker, new MessageEvent('message', {
							data: { type: 'scan-result', result: mockScanResult }
						}));
					}
				}, 10);

				const result = await promise;

				expect(result.locationIds).toEqual([]);
				expect(result.count).toBe(0);
			});

			it('should handle single location', async () => {
				const manager = new CSVProcessorManager();
				const file = createMockFile('single.csv', 2048, 'text/csv');

				const mockScanResult: ScanResult = {
					locationIds: ['Only Location'],
					count: 1,
					scanTimeMs: 30,
					fileSizeBytes: 2048
				};

				const promise = manager.scanLocationIds(file);

				setTimeout(() => {
					const worker = getLastWorkerInstance();
					if (worker?.onmessage) {
						worker.onmessage.call(worker, new MessageEvent('message', {
							data: { type: 'scan-result', result: mockScanResult }
						}));
					}
				}, 10);

				const result = await promise;

				expect(result.locationIds).toHaveLength(1);
				expect(result.locationIds[0]).toBe('Only Location');
			});
		});

		describe('State Management', () => {
			it('should set scanning flag during operation', () => {
				const manager = new CSVProcessorManager();
				const file = createMockFile('test.csv', 1024, 'text/csv');

				expect(manager.isScanning()).toBe(false);

				manager.scanLocationIds(file);

				expect(manager.isScanning()).toBe(true);
			});

			it('should clear scanning flag after completion', async () => {
				const manager = new CSVProcessorManager();
				const file = createMockFile('test.csv', 1024, 'text/csv');

				const promise = manager.scanLocationIds(file);

				setTimeout(() => {
					const worker = getLastWorkerInstance();
					if (worker?.onmessage) {
						worker.onmessage.call(worker, new MessageEvent('message', {
							data: {
								type: 'scan-result',
								result: {
									locationIds: ['Loc1', 'Loc2'],
									count: 2,
									scanTimeMs: 50,
									fileSizeBytes: 1024
								}
							}
						}));
					}
				}, 10);

				await promise;

				expect(manager.isScanning()).toBe(false);
			});

			it('should reject if already scanning', async () => {
				const manager = new CSVProcessorManager();
				const file1 = createMockFile('test1.csv', 1024, 'text/csv');
				const file2 = createMockFile('test2.csv', 2048, 'text/csv');

				manager.scanLocationIds(file1);

				await expect(manager.scanLocationIds(file2)).rejects.toThrow(
					'Already processing or scanning a file'
				);
			});

			it('should reject if already processing', async () => {
				const manager = new CSVProcessorManager();
				const file = createMockFile('test.csv', 1024, 'text/csv');

				manager.process(file, 'Location1', undefined, false);

				await expect(manager.scanLocationIds(file)).rejects.toThrow(
					'Already processing or scanning a file'
				);
			});

			it('should report busy during scanning', () => {
				const manager = new CSVProcessorManager();
				const file = createMockFile('test.csv', 1024, 'text/csv');

				manager.scanLocationIds(file);

				expect(manager.isBusy()).toBe(true);
			});
		});

		describe('Progress Callbacks', () => {
			it('should invoke progress callback during scanning', async () => {
				const manager = new CSVProcessorManager();
				const file = createMockFile('test.csv', 10240, 'text/csv');

				const progressUpdates: number[] = [];
				const progressCallback = vi.fn((progress: number) => {
					progressUpdates.push(progress);
				});

				const promise = manager.scanLocationIds(file, progressCallback);

				setTimeout(() => {
					const worker = getLastWorkerInstance();
					if (worker?.onmessage) {
						worker.onmessage.call(worker, new MessageEvent('message', {
							data: { type: 'progress', progress: 25, bytesProcessed: 2560, totalBytes: 10240 }
						}));
						worker.onmessage.call(worker, new MessageEvent('message', {
							data: { type: 'progress', progress: 50, bytesProcessed: 5120, totalBytes: 10240 }
						}));
						worker.onmessage.call(worker, new MessageEvent('message', {
							data: { type: 'progress', progress: 75, bytesProcessed: 7680, totalBytes: 10240 }
						}));

						worker.onmessage.call(worker, new MessageEvent('message', {
							data: {
								type: 'scan-result',
								result: {
									locationIds: ['A', 'B', 'C'],
									count: 3,
									scanTimeMs: 100,
									fileSizeBytes: 10240
								}
							}
						}));
					}
				}, 10);

				await promise;

				expect(progressCallback).toHaveBeenCalledTimes(3);
				expect(progressUpdates).toEqual([25, 50, 75]);
			});

			it('should work without progress callback', async () => {
				const manager = new CSVProcessorManager();
				const file = createMockFile('test.csv', 1024, 'text/csv');

				const promise = manager.scanLocationIds(file);

				setTimeout(() => {
					const worker = getLastWorkerInstance();
					if (worker?.onmessage) {
						worker.onmessage.call(worker, new MessageEvent('message', {
							data: {
								type: 'scan-result',
								result: {
									locationIds: ['Location1'],
									count: 1,
									scanTimeMs: 30,
									fileSizeBytes: 1024
								}
							}
						}));
					}
				}, 10);

				const result = await promise;
				expect(result.count).toBe(1);
			});
		});

		describe('Error Handling', () => {
			it('should reject on worker error message', async () => {
				const manager = new CSVProcessorManager();
				const file = createMockFile('test.csv', 1024, 'text/csv');

				const promise = manager.scanLocationIds(file);

				setTimeout(() => {
					const worker = getLastWorkerInstance();
					if (worker?.onmessage) {
						worker.onmessage.call(worker, new MessageEvent('message', {
							data: { type: 'error', error: 'CSV scan failed' }
						}));
					}
				}, 10);

				await expect(promise).rejects.toThrow('CSV scan failed');
				expect(manager.isScanning()).toBe(false);
			});

			it('should reject on worker error event', async () => {
				const manager = new CSVProcessorManager();
				const file = createMockFile('test.csv', 1024, 'text/csv');

				const promise = manager.scanLocationIds(file);

				setTimeout(() => {
					const worker = getLastWorkerInstance();
					if (worker?.onerror) {
						worker.onerror.call(worker, new ErrorEvent('error', {
							message: 'Worker crashed during scan'
						}));
					}
				}, 10);

				await expect(promise).rejects.toThrow('Worker error: Worker crashed during scan');
				expect(manager.isScanning()).toBe(false);
			});

			it('should cleanup worker on error', async () => {
				const manager = new CSVProcessorManager();
				const file = createMockFile('test.csv', 1024, 'text/csv');

				const promise = manager.scanLocationIds(file);

				setTimeout(() => {
					const worker = getLastWorkerInstance();
					if (worker?.onmessage) {
						worker.onmessage.call(worker, new MessageEvent('message', {
							data: { type: 'error', error: 'Scan failed' }
						}));
					}
				}, 10);

				await expect(promise).rejects.toThrow();

				expect(manager.isScanning()).toBe(false);
			});

			it('should reject if worker initialization fails', async () => {
				const originalWorker = (global as any).Worker;
				(global as any).Worker = function() {
					throw new Error('Worker initialization failed');
				};

				const manager = new CSVProcessorManager();
				const file = createMockFile('test.csv', 1024, 'text/csv');

				await expect(manager.scanLocationIds(file)).rejects.toThrow();

				(global as any).Worker = originalWorker;
			});
		});

		describe('Large File Handling', () => {
			it('should handle large file with many locations', async () => {
				const manager = new CSVProcessorManager();
				const file = createMockFile('large.csv', 400 * 1024 * 1024, 'text/csv'); // 400MB

				const manyLocations = Array.from({ length: 500 }, (_, i) => `Location-${i}`);
				const mockScanResult: ScanResult = {
					locationIds: manyLocations,
					count: 500,
					scanTimeMs: 1500,
					fileSizeBytes: 400 * 1024 * 1024
				};

				const promise = manager.scanLocationIds(file);

				setTimeout(() => {
					const worker = getLastWorkerInstance();
					if (worker?.onmessage) {
						worker.onmessage.call(worker, new MessageEvent('message', {
							data: { type: 'scan-result', result: mockScanResult }
						}));
					}
				}, 10);

				const result = await promise;

				expect(result.locationIds).toHaveLength(500);
				expect(result.count).toBe(500);
			});

			it('should handle file with special characters in location IDs', async () => {
				const manager = new CSVProcessorManager();
				const file = createMockFile('special.csv', 5120, 'text/csv');

				const mockScanResult: ScanResult = {
					locationIds: ["O'Hare Site", 'Site-123', 'Location (A)', 'Québec-1'],
					count: 4,
					scanTimeMs: 50,
					fileSizeBytes: 5120
				};

				const promise = manager.scanLocationIds(file);

				setTimeout(() => {
					const worker = getLastWorkerInstance();
					if (worker?.onmessage) {
						worker.onmessage.call(worker, new MessageEvent('message', {
							data: { type: 'scan-result', result: mockScanResult }
						}));
					}
				}, 10);

				const result = await promise;

				expect(result.locationIds).toContain("O'Hare Site");
				expect(result.locationIds).toContain('Québec-1');
			});
		});

		describe('Worker Lifecycle', () => {
			it('should cleanup worker after successful scan', async () => {
				const manager = new CSVProcessorManager();
				const file = createMockFile('test.csv', 1024, 'text/csv');

				const promise = manager.scanLocationIds(file);

				let workerInstance: Worker | null = null;

				setTimeout(() => {
					workerInstance = getLastWorkerInstance();

					if (workerInstance?.onmessage) {
						workerInstance.onmessage.call(workerInstance, new MessageEvent('message', {
							data: {
								type: 'scan-result',
								result: {
									locationIds: ['Loc1'],
									count: 1,
									scanTimeMs: 30,
									fileSizeBytes: 1024
								}
							}
						}));
					}
				}, 10);

				await promise;

				// With worker pooling, the worker should have handlers cleared (not terminated)
				expect(workerInstance?.onmessage).toBeNull();
				expect(workerInstance?.onerror).toBeNull();

				// Worker should be returned to pool (not terminated)
				const poolStats = manager.getWorkerPoolStats();
				expect(poolStats.pooled).toBe(1);
			});

			it('should allow processing after scan completes', async () => {
				const manager = new CSVProcessorManager();
				const file = createMockFile('test.csv', 1024, 'text/csv');

				// First scan
				const scanPromise = manager.scanLocationIds(file);
				setTimeout(() => {
					const worker = getLastWorkerInstance();
					if (worker?.onmessage) {
						worker.onmessage.call(worker, new MessageEvent('message', {
							data: {
								type: 'scan-result',
								result: {
									locationIds: ['Loc1'],
									count: 1,
									scanTimeMs: 30,
									fileSizeBytes: 1024
								}
							}
						}));
					}
				}, 10);
				await scanPromise;

				// Then process
				const processPromise = manager.process(file, 'Loc1', undefined, false);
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
									locationId: 'Loc1'
								}
							}
						}));
					}
				}, 10);

				const result = await processPromise;
				expect(result.average).toBe(8.5);
			});
		});

		describe('isScanning() method', () => {
			it('should return false initially', () => {
				const manager = new CSVProcessorManager();
				expect(manager.isScanning()).toBe(false);
			});

			it('should return true during scanning', () => {
				const manager = new CSVProcessorManager();
				const file = createMockFile('test.csv', 1024, 'text/csv');

				manager.scanLocationIds(file);
				expect(manager.isScanning()).toBe(true);
			});

			it('should return false after completion', async () => {
				const manager = new CSVProcessorManager();
				const file = createMockFile('test.csv', 1024, 'text/csv');

				const promise = manager.scanLocationIds(file);

				setTimeout(() => {
					const worker = getLastWorkerInstance();
					if (worker?.onmessage) {
						worker.onmessage.call(worker, new MessageEvent('message', {
							data: {
								type: 'scan-result',
								result: {
									locationIds: ['Loc1'],
									count: 1,
									scanTimeMs: 30,
									fileSizeBytes: 1024
								}
							}
						}));
					}
				}, 10);

				await promise;
				expect(manager.isScanning()).toBe(false);
			});
		});

		describe('isBusy() method', () => {
			it('should return true when scanning', () => {
				const manager = new CSVProcessorManager();
				const file = createMockFile('test.csv', 1024, 'text/csv');

				manager.scanLocationIds(file);
				expect(manager.isBusy()).toBe(true);
			});

			it('should return true when processing', () => {
				const manager = new CSVProcessorManager();
				const file = createMockFile('test.csv', 1024, 'text/csv');

				manager.process(file, 'Location1', undefined, false);
				expect(manager.isBusy()).toBe(true);
			});

			it('should return false when idle', () => {
				const manager = new CSVProcessorManager();
				expect(manager.isBusy()).toBe(false);
			});
		});
	});
});
