/**
 * Utilities Index
 *
 * This module exports all utility functions for easy importing.
 * All functions are pure (no side effects) and can be used throughout
 * the application, including in Web Workers.
 */

// Calculator utilities
export {
	parseNumericValue,
	calculateAverage,
	formatNumber,
	formatFileSize,
	formatProcessingTime,
	hasMemoryAPI,
	captureMemorySnapshot,
	calculateMemoryDelta,
	formatMemorySize,
	bytesToMB
} from './calculator';

// Validation utilities
export {
	validateFileType,
	validateFileSize,
	validateLocationId,
	validateCSVHeaders,
	validateFile
} from './validators';

// Worker Manager
export { CSVProcessorManager, createCSVProcessorManager } from './workerManager';
export type { ProgressCallback } from './workerManager';

// Configuration
export { default as config } from '../config';
export { fileConfig, processingConfig, performanceConfig, appConfig } from '../config';
export type { Config } from '../config';
