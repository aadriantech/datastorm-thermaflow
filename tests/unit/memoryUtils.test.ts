import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
	hasMemoryAPI,
	captureMemorySnapshot,
	calculateMemoryDelta,
	formatMemorySize,
	bytesToMB
} from '$lib/utils/calculator';

/**
 * Memory Utilities Tests
 *
 * Comprehensive unit tests for memory profiling utility functions.
 * Tests cover:
 * - Positive cases (normal operation)
 * - Negative cases (error handling)
 * - Edge cases (boundary conditions)
 * - SSR safety (browser vs server environment)
 */

describe('Memory Utilities', () => {
	describe('hasMemoryAPI', () => {
		describe('Positive Cases', () => {
			it('should return true when performance.memory exists', () => {
				// Mock performance.memory
				const mockPerformance = {
					memory: {
						usedJSHeapSize: 10000000,
						totalJSHeapSize: 20000000,
						jsHeapSizeLimit: 2147483648
					}
				};

				// @ts-expect-error - Mocking global
				global.performance = mockPerformance;

				expect(hasMemoryAPI()).toBe(true);
			});
		});

		describe('Negative Cases', () => {
			it('should return false when performance is undefined', () => {
				// @ts-expect-error - Intentionally setting to undefined
				global.performance = undefined;

				expect(hasMemoryAPI()).toBe(false);
			});

			it('should return false when performance.memory is missing', () => {
				// @ts-expect-error - Mocking without memory
				global.performance = {};

				expect(hasMemoryAPI()).toBe(false);
			});
		});

		describe('SSR Safety', () => {
			it('should not throw in Node.js environment (no performance object)', () => {
				const originalPerformance = global.performance;
				// @ts-expect-error - Simulating Node.js environment
				delete global.performance;

				expect(() => hasMemoryAPI()).not.toThrow();
				expect(hasMemoryAPI()).toBe(false);

				// Restore
				global.performance = originalPerformance;
			});
		});
	});

	describe('captureMemorySnapshot', () => {
		describe('Positive Cases', () => {
			it('should return memory usage when API is available', () => {
				const mockMemory = {
					usedJSHeapSize: 12345678,
					totalJSHeapSize: 20000000,
					jsHeapSizeLimit: 2147483648
				};

				// @ts-expect-error - Mocking global
				global.performance = { memory: mockMemory };

				const snapshot = captureMemorySnapshot();
				expect(snapshot).toBe(12345678);
			});

			it('should return current heap size', () => {
				const mockMemory = {
					usedJSHeapSize: 50000000,
					totalJSHeapSize: 100000000,
					jsHeapSizeLimit: 2147483648
				};

				// @ts-expect-error - Mocking global
				global.performance = { memory: mockMemory };

				expect(captureMemorySnapshot()).toBe(50000000);
			});
		});

		describe('Negative Cases', () => {
			it('should return null when performance is undefined', () => {
				// @ts-expect-error - Intentionally setting to undefined
				global.performance = undefined;

				expect(captureMemorySnapshot()).toBeNull();
			});

			it('should return null when memory API is not available', () => {
				// @ts-expect-error - Mocking without memory
				global.performance = {};

				expect(captureMemorySnapshot()).toBeNull();
			});

			it('should handle exceptions gracefully', () => {
				// Mock performance.memory to throw
				const mockMemory = {
					get usedJSHeapSize() {
						throw new Error('Access denied');
					}
				};

				// @ts-expect-error - Mocking global
				global.performance = { memory: mockMemory };

				// Should catch error and return null
				expect(captureMemorySnapshot()).toBeNull();
			});
		});

		describe('Edge Cases', () => {
			it('should handle zero memory usage', () => {
				const mockMemory = {
					usedJSHeapSize: 0,
					totalJSHeapSize: 1000000,
					jsHeapSizeLimit: 2147483648
				};

				// @ts-expect-error - Mocking global
				global.performance = { memory: mockMemory };

				expect(captureMemorySnapshot()).toBe(0);
			});

			it('should handle very large memory values', () => {
				const mockMemory = {
					usedJSHeapSize: 2000000000, // ~2GB
					totalJSHeapSize: 2147483648,
					jsHeapSizeLimit: 2147483648
				};

				// @ts-expect-error - Mocking global
				global.performance = { memory: mockMemory };

				expect(captureMemorySnapshot()).toBe(2000000000);
			});
		});
	});

	describe('calculateMemoryDelta', () => {
		describe('Positive Cases', () => {
			it('should calculate positive delta correctly', () => {
				const before = 10000000; // 10MB
				const after = 15000000; // 15MB

				expect(calculateMemoryDelta(before, after)).toBe(5000000);
			});

			it('should handle zero delta', () => {
				const memory = 10000000;

				expect(calculateMemoryDelta(memory, memory)).toBe(0);
			});

			it('should handle large deltas', () => {
				const before = 100000000; // ~100MB
				const after = 500000000; // ~500MB

				expect(calculateMemoryDelta(before, after)).toBe(400000000);
			});
		});

		describe('Negative Cases', () => {
			it('should return null when before is null', () => {
				expect(calculateMemoryDelta(null, 10000000)).toBeNull();
			});

			it('should return null when after is null', () => {
				expect(calculateMemoryDelta(10000000, null)).toBeNull();
			});

			it('should return null when both are null', () => {
				expect(calculateMemoryDelta(null, null)).toBeNull();
			});
		});

		describe('Edge Cases', () => {
			it('should return 0 when after < before (garbage collection)', () => {
				const before = 15000000;
				const after = 10000000; // GC happened

				// Should return 0, not negative
				expect(calculateMemoryDelta(before, after)).toBe(0);
			});

			it('should handle zero values', () => {
				expect(calculateMemoryDelta(0, 10000000)).toBe(10000000);
				expect(calculateMemoryDelta(10000000, 0)).toBe(0);
				expect(calculateMemoryDelta(0, 0)).toBe(0);
			});

			it('should handle very small deltas', () => {
				const before = 10000000;
				const after = 10000001;

				expect(calculateMemoryDelta(before, after)).toBe(1);
			});
		});
	});

	describe('formatMemorySize', () => {
		describe('Positive Cases', () => {
			it('should format bytes to MB with 2 decimal places', () => {
				const bytes = 10485760; // 10 MB exactly

				expect(formatMemorySize(bytes)).toBe('10.00 MB');
			});

			it('should format partial megabytes', () => {
				const bytes = 13107200; // 12.5 MB

				expect(formatMemorySize(bytes)).toBe('12.50 MB');
			});

			it('should round to 2 decimal places', () => {
				const bytes = 1234567; // ~1.177 MB

				expect(formatMemorySize(bytes)).toBe('1.18 MB');
			});
		});

		describe('Negative Cases', () => {
			it('should return "N/A" for null', () => {
				expect(formatMemorySize(null)).toBe('N/A');
			});

			it('should return "N/A" for undefined', () => {
				expect(formatMemorySize(undefined as any)).toBe('N/A');
			});
		});

		describe('Edge Cases', () => {
			it('should handle zero bytes', () => {
				expect(formatMemorySize(0)).toBe('0.00 MB');
			});

			it('should handle very small values', () => {
				const bytes = 1024; // 1 KB = 0.000976... MB

				expect(formatMemorySize(bytes)).toBe('0.00 MB');
			});

			it('should handle very large values', () => {
				const bytes = 2147483648; // 2 GB = 2048 MB

				expect(formatMemorySize(bytes)).toBe('2048.00 MB');
			});

			it('should handle fractional bytes', () => {
				const bytes = 1048576.5; // 1.0000004768... MB

				expect(formatMemorySize(bytes)).toBe('1.00 MB');
			});
		});
	});

	describe('bytesToMB', () => {
		describe('Positive Cases', () => {
			it('should convert bytes to megabytes', () => {
				const bytes = 10485760; // 10 MB

				expect(bytesToMB(bytes)).toBe(10);
			});

			it('should return fractional megabytes', () => {
				const bytes = 13107200; // 12.5 MB

				expect(bytesToMB(bytes)).toBe(12.5);
			});

			it('should handle precise conversions', () => {
				const bytes = 1048576; // 1 MB exactly

				expect(bytesToMB(bytes)).toBe(1);
			});
		});

		describe('Negative Cases', () => {
			it('should return null for null input', () => {
				expect(bytesToMB(null)).toBeNull();
			});

			it('should return null for undefined input', () => {
				expect(bytesToMB(undefined as any)).toBeNull();
			});
		});

		describe('Edge Cases', () => {
			it('should handle zero bytes', () => {
				expect(bytesToMB(0)).toBe(0);
			});

			it('should handle very small values', () => {
				const bytes = 1024; // 1 KB

				expect(bytesToMB(bytes)).toBeCloseTo(0.0009765625, 10);
			});

			it('should handle very large values', () => {
				const bytes = 2147483648; // 2 GB

				expect(bytesToMB(bytes)).toBe(2048);
			});

			it('should maintain precision for fractional results', () => {
				const bytes = 1572864; // 1.5 MB

				expect(bytesToMB(bytes)).toBe(1.5);
			});
		});
	});

	describe('Integration Tests', () => {
		it('should work together for complete memory profiling workflow', () => {
			// Setup mock
			const mockMemory = {
				usedJSHeapSize: 10000000,
				totalJSHeapSize: 20000000,
				jsHeapSizeLimit: 2147483648
			};

			// @ts-expect-error - Mocking global
			global.performance = { memory: mockMemory };

			// Check API availability
			expect(hasMemoryAPI()).toBe(true);

			// Capture before snapshot
			const before = captureMemorySnapshot();
			expect(before).toBe(10000000);

			// Simulate memory increase
			mockMemory.usedJSHeapSize = 15000000;

			// Capture after snapshot
			const after = captureMemorySnapshot();
			expect(after).toBe(15000000);

			// Calculate delta
			const delta = calculateMemoryDelta(before, after);
			expect(delta).toBe(5000000);

			// Format for display
			const formatted = formatMemorySize(delta);
			expect(formatted).toBe('4.77 MB');

			// Convert to MB for calculations
			const mb = bytesToMB(delta);
			expect(mb).toBeCloseTo(4.76837158203125, 10);
		});

		it('should handle complete workflow with no memory API', () => {
			// @ts-expect-error - Simulating no API
			global.performance = undefined;

			expect(hasMemoryAPI()).toBe(false);
			expect(captureMemorySnapshot()).toBeNull();
			expect(calculateMemoryDelta(null, null)).toBeNull();
			expect(formatMemorySize(null)).toBe('N/A');
			expect(bytesToMB(null)).toBeNull();
		});
	});

	describe('Export Validation', () => {
		it('should export all memory utility functions', () => {
			expect(hasMemoryAPI).toBeDefined();
			expect(captureMemorySnapshot).toBeDefined();
			expect(calculateMemoryDelta).toBeDefined();
			expect(formatMemorySize).toBeDefined();
			expect(bytesToMB).toBeDefined();
		});

		it('should export functions with correct types', () => {
			expect(typeof hasMemoryAPI).toBe('function');
			expect(typeof captureMemorySnapshot).toBe('function');
			expect(typeof calculateMemoryDelta).toBe('function');
			expect(typeof formatMemorySize).toBe('function');
			expect(typeof bytesToMB).toBe('function');
		});
	});
});
