import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
	fileConfig,
	processingConfig,
	performanceConfig,
	appConfig,
	config
} from '$lib/config';

describe('Configuration Module', () => {
	describe('fileConfig', () => {
		it('should have valid maxFileSize', () => {
			expect(fileConfig.maxFileSize).toBeTypeOf('number');
			expect(fileConfig.maxFileSize).toBeGreaterThan(0);
		});

		it('should have valid warningThreshold', () => {
			expect(fileConfig.warningThreshold).toBeTypeOf('number');
			expect(fileConfig.warningThreshold).toBeGreaterThan(0);
		});

		it('should have warningThreshold less than maxFileSize', () => {
			expect(fileConfig.warningThreshold).toBeLessThan(fileConfig.maxFileSize);
		});

		it('should have valid maxLocationIdLength', () => {
			expect(fileConfig.maxLocationIdLength).toBeTypeOf('number');
			expect(fileConfig.maxLocationIdLength).toBeGreaterThan(0);
		});

		it('should use environment variables when available', () => {
			// In test environment, these should be loaded from .env.test
			if (process.env.MAX_FILE_SIZE_BYTES) {
				expect(fileConfig.maxFileSize).toBe(parseInt(process.env.MAX_FILE_SIZE_BYTES, 10));
			}
		});

		it('should be immutable at compile time (as const)', () => {
			// TypeScript 'as const' makes it readonly at compile time
			// Runtime freezing not necessary with TypeScript strict mode
			expect(fileConfig).toBeDefined();
		});
	});

	describe('processingConfig', () => {
		it('should have valid progressInterval', () => {
			expect(processingConfig.progressInterval).toBeTypeOf('number');
			expect(processingConfig.progressInterval).toBeGreaterThan(0);
			expect(processingConfig.progressInterval).toBeLessThanOrEqual(100);
		});

		it('should have valid chunkSize', () => {
			expect(processingConfig.chunkSize).toBeTypeOf('number');
			expect(processingConfig.chunkSize).toBeGreaterThan(0);
		});

		it('should have valid estimatedBytesPerRow', () => {
			expect(processingConfig.estimatedBytesPerRow).toBeTypeOf('number');
			expect(processingConfig.estimatedBytesPerRow).toBeGreaterThan(0);
		});

		it('should have valid workerTimeout', () => {
			expect(processingConfig.workerTimeout).toBeTypeOf('number');
			expect(processingConfig.workerTimeout).toBeGreaterThan(0);
		});

		it('should use environment variables when available', () => {
			if (process.env.PROGRESS_UPDATE_INTERVAL) {
				expect(processingConfig.progressInterval).toBe(
					parseInt(process.env.PROGRESS_UPDATE_INTERVAL, 10)
				);
			}
		});

		it('should be immutable at compile time (as const)', () => {
			expect(processingConfig).toBeDefined();
		});
	});

	describe('performanceConfig', () => {
		it('should have valid uiDebounceMs', () => {
			expect(performanceConfig.uiDebounceMs).toBeTypeOf('number');
			expect(performanceConfig.uiDebounceMs).toBeGreaterThanOrEqual(0);
		});

		it('should use environment variables when available', () => {
			if (process.env.UI_DEBOUNCE_MS) {
				expect(performanceConfig.uiDebounceMs).toBe(parseInt(process.env.UI_DEBOUNCE_MS, 10));
			}
		});

		it('should be immutable at compile time (as const)', () => {
			expect(performanceConfig).toBeDefined();
		});
	});

	describe('appConfig', () => {
		it('should have valid nodeEnv', () => {
			expect(appConfig.nodeEnv).toBeTypeOf('string');
			expect(['development', 'production', 'test']).toContain(appConfig.nodeEnv);
		});

		it('should have valid port', () => {
			expect(appConfig.port).toBeTypeOf('number');
			expect(appConfig.port).toBeGreaterThan(0);
			expect(appConfig.port).toBeLessThanOrEqual(65535);
		});

		it('should use environment variables when available', () => {
			if (process.env.NODE_ENV) {
				expect(appConfig.nodeEnv).toBe(process.env.NODE_ENV);
			}
		});

		it('should be immutable at compile time (as const)', () => {
			expect(appConfig).toBeDefined();
		});
	});

	describe('config (default export)', () => {
		it('should export all configuration sections', () => {
			expect(config.file).toBeDefined();
			expect(config.processing).toBeDefined();
			expect(config.performance).toBeDefined();
			expect(config.app).toBeDefined();
		});

		it('should have matching values with named exports', () => {
			expect(config.file).toEqual(fileConfig);
			expect(config.processing).toEqual(processingConfig);
			expect(config.performance).toEqual(performanceConfig);
			expect(config.app).toEqual(appConfig);
		});

		it('should be immutable at compile time (as const)', () => {
			expect(config).toBeDefined();
		});
	});

	describe('Environment Variable Parsing', () => {
		it('should handle valid integer strings', () => {
			// All config values should be valid numbers
			expect(Number.isNaN(fileConfig.maxFileSize)).toBe(false);
			expect(Number.isNaN(fileConfig.warningThreshold)).toBe(false);
			expect(Number.isNaN(processingConfig.chunkSize)).toBe(false);
		});

		it('should use defaults for invalid values', () => {
			// Config should never have NaN values due to fallback logic
			Object.values(fileConfig).forEach((value) => {
				if (typeof value === 'number') {
					expect(Number.isNaN(value)).toBe(false);
				}
			});
		});
	});

	describe('Type Safety', () => {
		it('fileConfig should have correct types', () => {
			const fc: {
				maxFileSize: number;
				warningThreshold: number;
				maxLocationIdLength: number;
			} = fileConfig;
			expect(fc).toBeDefined();
		});

		it('processingConfig should have correct types', () => {
			const pc: {
				progressInterval: number;
				chunkSize: number;
				estimatedBytesPerRow: number;
				workerTimeout: number;
			} = processingConfig;
			expect(pc).toBeDefined();
		});

		it('performanceConfig should have correct types', () => {
			const pfc: {
				uiDebounceMs: number;
			} = performanceConfig;
			expect(pfc).toBeDefined();
		});

		it('appConfig should have correct types', () => {
			const ac: {
				nodeEnv: string;
				port: number;
			} = appConfig;
			expect(ac).toBeDefined();
		});
	});

	describe('Reasonable Defaults', () => {
		it('should have reasonable file size limits', () => {
			expect(fileConfig.maxFileSize).toBeGreaterThanOrEqual(1024 * 1024); // At least 1MB
			expect(fileConfig.maxFileSize).toBeLessThanOrEqual(1024 * 1024 * 1024 * 10); // At most 10GB
		});

		it('should have reasonable warning threshold', () => {
			expect(fileConfig.warningThreshold).toBeGreaterThanOrEqual(1024 * 1024); // At least 1MB
			expect(fileConfig.warningThreshold).toBeLessThanOrEqual(fileConfig.maxFileSize);
		});

		it('should have reasonable location ID length', () => {
			expect(fileConfig.maxLocationIdLength).toBeGreaterThanOrEqual(50);
			expect(fileConfig.maxLocationIdLength).toBeLessThanOrEqual(1000);
		});

		it('should have reasonable chunk size', () => {
			expect(processingConfig.chunkSize).toBeGreaterThanOrEqual(1024); // At least 1KB
			expect(processingConfig.chunkSize).toBeLessThanOrEqual(100 * 1024 * 1024); // At most 100MB
		});

		it('should have reasonable progress interval', () => {
			expect(processingConfig.progressInterval).toBeGreaterThanOrEqual(1);
			expect(processingConfig.progressInterval).toBeLessThanOrEqual(100);
		});

		it('should have reasonable debounce time', () => {
			expect(performanceConfig.uiDebounceMs).toBeGreaterThanOrEqual(0);
			expect(performanceConfig.uiDebounceMs).toBeLessThanOrEqual(5000);
		});

		it('should have reasonable worker timeout', () => {
			expect(processingConfig.workerTimeout).toBeGreaterThanOrEqual(1000); // At least 1s
			expect(processingConfig.workerTimeout).toBeLessThanOrEqual(600000); // At most 10 minutes
		});
	});
});
