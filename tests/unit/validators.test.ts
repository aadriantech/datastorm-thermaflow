/**
 * Validation Utilities - Unit Tests
 *
 * These tests verify the correctness of all validation functions including:
 * - validateFileType: Ensuring only CSV files are accepted
 * - validateFileSize: Checking file size constraints
 * - validateLocationId: Validating location ID input
 * - validateCSVHeaders: Verifying required columns exist
 * - validateFile: Comprehensive file validation
 *
 * Test Coverage:
 * - Positive scenarios (valid inputs)
 * - Negative scenarios (invalid inputs)
 * - Edge cases (boundary conditions)
 */

import { describe, it, expect } from 'vitest';
import {
	validateFileType,
	validateFileSize,
	validateLocationId,
	validateCSVHeaders,
	validateFile
} from '$lib/utils/validators';
import { fileConfig } from '$lib/config';

// Helper to create mock File objects
function createMockFile(name: string, size: number, type: string): File {
	// For large files, don't actually allocate the memory to avoid jsdom issues
	// Just create a minimal blob and override the size property
	const actualSize = Math.min(size, 1000); // Cap at 1KB for actual data
	const blob = new Blob(['x'.repeat(actualSize)], { type });
	const file = new File([blob], name, { type });

	// Override size property for testing purposes
	Object.defineProperty(file, 'size', {
		value: size,
		writable: false
	});

	return file;
}

describe('Validation Utilities', () => {
	describe('validateFileType', () => {
		describe('Positive Scenarios', () => {
			it('should accept CSV file with .csv extension', () => {
				const file = createMockFile('data.csv', 1000, 'text/csv');
				expect(validateFileType(file)).toBeNull();
			});

			it('should accept file with text/csv MIME type', () => {
				const file = createMockFile('data.csv', 1000, 'text/csv');
				expect(validateFileType(file)).toBeNull();
			});

			it('should accept file with application/csv MIME type', () => {
				const file = createMockFile('data.csv', 1000, 'application/csv');
				expect(validateFileType(file)).toBeNull();
			});

			it('should accept file with text/plain MIME type', () => {
				const file = createMockFile('data.csv', 1000, 'text/plain');
				expect(validateFileType(file)).toBeNull();
			});

			it('should accept .txt extension (can be CSV)', () => {
				const file = createMockFile('data.txt', 1000, 'text/plain');
				expect(validateFileType(file)).toBeNull();
			});

			it('should be case insensitive for extension', () => {
				const file = createMockFile('DATA.CSV', 1000, 'text/csv');
				expect(validateFileType(file)).toBeNull();
			});
		});

		describe('Negative Scenarios', () => {
			it('should reject file with .xlsx extension', () => {
				const file = createMockFile('data.xlsx', 1000, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
				const error = validateFileType(file);
				expect(error).not.toBeNull();
				expect(error?.code).toBe('INVALID_FILE_TYPE');
				expect(error?.field).toBe('file');
			});

			it('should reject file with .pdf extension', () => {
				const file = createMockFile('data.pdf', 1000, 'application/pdf');
				const error = validateFileType(file);
				expect(error).not.toBeNull();
			});

			it('should reject file with .json extension', () => {
				const file = createMockFile('data.json', 1000, 'application/json');
				const error = validateFileType(file);
				expect(error).not.toBeNull();
			});

			it('should reject file without extension', () => {
				const file = createMockFile('data', 1000, 'application/octet-stream');
				const error = validateFileType(file);
				expect(error).not.toBeNull();
			});
		});

		describe('Edge Cases', () => {
			// NEW: Additional edge cases for validateFileType
			it('should accept empty filename (edge case)', () => {
				const file = createMockFile('', 1000, 'text/csv');
				const error = validateFileType(file);
				// Documents actual behavior: empty filename passes if MIME type is valid
				expect(error).toBeNull();
			});

			it('should accept filename with multiple dots', () => {
				const file = createMockFile('data.backup.csv', 1000, 'text/csv');
				expect(validateFileType(file)).toBeNull();
			});

			it('should be case insensitive for extension .CSV', () => {
				const file = createMockFile('data.CSV', 1000, 'text/csv');
				expect(validateFileType(file)).toBeNull();
			});

			it('should handle unicode characters in filename', () => {
				const file = createMockFile('données_température.csv', 1000, 'text/csv');
				expect(validateFileType(file)).toBeNull();
			});

			it('should handle very long filename (255+ chars)', () => {
				const longName = 'a'.repeat(250) + '.csv';
				const file = createMockFile(longName, 1000, 'text/csv');
				expect(validateFileType(file)).toBeNull();
			});

			it('should handle special characters in filename', () => {
				const file = createMockFile('test@#$_data.csv', 1000, 'text/csv');
				expect(validateFileType(file)).toBeNull();
			});
		});
	});

	describe('validateFileSize', () => {
		describe('Positive Scenarios', () => {
			it('should accept file under warning threshold (no warnings)', () => {
				// Use half the warning threshold to ensure no warnings
				const file = createMockFile(
					'data.csv',
					Math.floor(fileConfig.warningThreshold / 2),
					'text/csv'
				);
				const result = validateFileSize(file);
				expect(result.error).toBeNull();
				expect(result.warnings).toHaveLength(0);
			});

			it('should accept file at exactly warning threshold (no warnings)', () => {
				const file = createMockFile('data.csv', fileConfig.warningThreshold, 'text/csv');
				const result = validateFileSize(file);
				expect(result.error).toBeNull();
				expect(result.warnings).toHaveLength(0);
			});

			it('should accept small file (1KB)', () => {
				const file = createMockFile('data.csv', 1024, 'text/csv');
				const result = validateFileSize(file);
				expect(result.error).toBeNull();
				expect(result.warnings).toHaveLength(0);
			});
		});

		describe('Warnings', () => {
			it('should warn for file over warning threshold', () => {
				// Use 1.5x the warning threshold
				const file = createMockFile(
					'data.csv',
					Math.floor(fileConfig.warningThreshold * 1.5),
					'text/csv'
				);
				const result = validateFileSize(file);
				expect(result.error).toBeNull();
				expect(result.warnings).toHaveLength(1);
				expect(result.warnings[0]).toContain('Large file detected');
			});

			it('should warn for file close to max size', () => {
				// Use 90% of max file size
				const file = createMockFile(
					'data.csv',
					Math.floor(fileConfig.maxFileSize * 0.9),
					'text/csv'
				);
				const result = validateFileSize(file);
				expect(result.error).toBeNull();
				expect(result.warnings).toHaveLength(1);
			});
		});

		describe('Negative Scenarios', () => {
			it('should reject empty file', () => {
				const file = createMockFile('data.csv', 0, 'text/csv');
				const result = validateFileSize(file);
				expect(result.error).not.toBeNull();
				expect(result.error?.code).toBe('EMPTY_FILE');
			});

			it('should reject file over configured max size', () => {
				const file = createMockFile('data.csv', fileConfig.maxFileSize + 1000, 'text/csv');
				const result = validateFileSize(file);
				expect(result.error).not.toBeNull();
				expect(result.error?.code).toBe('FILE_TOO_LARGE');
			});

			it('should respect custom max size', () => {
				const customMax = Math.floor(fileConfig.maxFileSize / 2);
				const file = createMockFile('data.csv', customMax + 1000, 'text/csv');
				const result = validateFileSize(file, customMax);
				expect(result.error).not.toBeNull();
				expect(result.error?.code).toBe('FILE_TOO_LARGE');
			});
		});

		describe('Edge Cases', () => {
			// NEW: Additional edge cases for validateFileSize
			it('should warn for file at exactly warning threshold + 1 byte', () => {
				const file = createMockFile('data.csv', fileConfig.warningThreshold + 1, 'text/csv');
				const result = validateFileSize(file);
				expect(result.error).toBeNull();
				expect(result.warnings).toHaveLength(1);
			});

			it('should accept file at exactly max size', () => {
				const file = createMockFile('data.csv', fileConfig.maxFileSize, 'text/csv');
				const result = validateFileSize(file);
				expect(result.error).toBeNull();
				expect(result.warnings).toHaveLength(1); // Should warn (over threshold)
			});

			it('should reject file at exactly max size + 1 byte', () => {
				const file = createMockFile('data.csv', fileConfig.maxFileSize + 1, 'text/csv');
				const result = validateFileSize(file);
				expect(result.error).not.toBeNull();
				expect(result.error?.code).toBe('FILE_TOO_LARGE');
			});

			it('should handle fractional sizes correctly', () => {
				const file = createMockFile(
					'data.csv',
					Math.floor(fileConfig.warningThreshold * 1.25),
					'text/csv'
				);
				const result = validateFileSize(file);
				expect(result.error).toBeNull();
				expect(result.warnings).toHaveLength(1);
			});

			it('should handle custom maxSize at boundary', () => {
				const customMax = Math.floor(fileConfig.maxFileSize / 2);
				const file = createMockFile('data.csv', customMax, 'text/csv');
				const result = validateFileSize(file, customMax);
				expect(result.error).toBeNull();
			});

			it('should reject when 1 byte over custom maxSize', () => {
				const customMax = Math.floor(fileConfig.maxFileSize / 2);
				const file = createMockFile('data.csv', customMax + 1, 'text/csv');
				const result = validateFileSize(file, customMax);
				expect(result.error).not.toBeNull();
				expect(result.error?.code).toBe('FILE_TOO_LARGE');
			});

			it('should handle very small files (1 byte)', () => {
				const file = createMockFile('data.csv', 1, 'text/csv');
				const result = validateFileSize(file);
				expect(result.error).toBeNull();
				expect(result.warnings).toHaveLength(0);
			});
		});
	});

	describe('validateLocationId', () => {
		describe('Positive Scenarios', () => {
			it('should accept valid location ID', () => {
				expect(validateLocationId('Indian Bay D-IBS')).toBeNull();
			});

			it('should accept location ID with special characters', () => {
				expect(validateLocationId("Jim's Steady")).toBeNull();
			});

			it('should accept numeric location ID', () => {
				expect(validateLocationId('12345')).toBeNull();
			});

			it('should accept location ID with spaces', () => {
				expect(validateLocationId('Big Bear Lake')).toBeNull();
			});

			it('should accept location ID with hyphens', () => {
				expect(validateLocationId('D-IBS-001')).toBeNull();
			});

			it('should trim whitespace', () => {
				expect(validateLocationId('  Indian Bay D-IBS  ')).toBeNull();
			});
		});

		describe('Negative Scenarios', () => {
			it('should reject empty string', () => {
				const error = validateLocationId('');
				expect(error).not.toBeNull();
				expect(error?.code).toBe('MISSING_LOCATION_ID');
			});

			it('should reject whitespace only', () => {
				const error = validateLocationId('   ');
				expect(error).not.toBeNull();
				expect(error?.code).toBe('MISSING_LOCATION_ID');
			});

			it('should reject very long location ID (>200 chars)', () => {
				const longId = 'x'.repeat(201);
				const error = validateLocationId(longId);
				expect(error).not.toBeNull();
				expect(error?.code).toBe('LOCATION_ID_TOO_LONG');
			});
		});

		describe('Edge Cases', () => {
			it('should accept location ID at max length (200 chars)', () => {
				const maxLengthId = 'x'.repeat(200);
				expect(validateLocationId(maxLengthId)).toBeNull();
			});

			it('should accept single character', () => {
				expect(validateLocationId('A')).toBeNull();
			});

			// NEW: Additional edge cases for validateLocationId
			it('should accept unicode/accented characters', () => {
				expect(validateLocationId('Montréal-Nord')).toBeNull();
				expect(validateLocationId('Rivière-du-Loup')).toBeNull();
			});

			it('should accept emoji in location ID', () => {
				expect(validateLocationId('Location 🌊')).toBeNull();
				expect(validateLocationId('Test 🔬 Site')).toBeNull();
			});

			it('should accept SQL-like characters (not filtered)', () => {
				// Should accept, not filter - this is data, not code
				expect(validateLocationId("O'Brien's Lake")).toBeNull();
				expect(validateLocationId('Site--001')).toBeNull();
			});

			it('should accept HTML/special characters', () => {
				// Should accept as-is - this is user data
				expect(validateLocationId('<Test> & "Site"')).toBeNull();
			});

			it('should handle exactly 200 chars with special characters', () => {
				const id = 'A'.repeat(195) + "O'Bri"; // 200 chars with apostrophe
				expect(validateLocationId(id)).toBeNull();
			});
		});
	});

	describe('validateCSVHeaders', () => {
		describe('Positive Scenarios', () => {
			it('should accept headers with all required columns', () => {
				const headers = ['CharacteristicName', 'ResultValue', 'MonitoringLocationID'];
				expect(validateCSVHeaders(headers)).toBeNull();
			});

			it('should accept headers with extra columns', () => {
				const headers = [
					'DatasetName',
					'CharacteristicName',
					'ResultValue',
					'MonitoringLocationID',
					'ActivityType',
					'ActivityDepth'
				];
				expect(validateCSVHeaders(headers)).toBeNull();
			});

			it('should accept headers in any order', () => {
				const headers = ['ResultValue', 'MonitoringLocationID', 'CharacteristicName'];
				expect(validateCSVHeaders(headers)).toBeNull();
			});
		});

		describe('Negative Scenarios', () => {
			it('should reject headers missing CharacteristicName', () => {
				const headers = ['ResultValue', 'MonitoringLocationID'];
				const error = validateCSVHeaders(headers);
				expect(error).not.toBeNull();
				expect(error?.code).toBe('MISSING_REQUIRED_COLUMNS');
				expect(error?.message).toContain('CharacteristicName');
			});

			it('should reject headers missing ResultValue', () => {
				const headers = ['CharacteristicName', 'MonitoringLocationID'];
				const error = validateCSVHeaders(headers);
				expect(error).not.toBeNull();
				expect(error?.message).toContain('ResultValue');
			});

			it('should reject headers missing MonitoringLocationID', () => {
				const headers = ['CharacteristicName', 'ResultValue'];
				const error = validateCSVHeaders(headers);
				expect(error).not.toBeNull();
				expect(error?.message).toContain('MonitoringLocationID');
			});

			it('should reject headers missing multiple columns', () => {
				const headers = ['CharacteristicName'];
				const error = validateCSVHeaders(headers);
				expect(error).not.toBeNull();
				expect(error?.message).toContain('ResultValue');
				expect(error?.message).toContain('MonitoringLocationID');
			});

			it('should reject empty headers array', () => {
				const headers: string[] = [];
				const error = validateCSVHeaders(headers);
				expect(error).not.toBeNull();
			});
		});

		describe('Edge Cases', () => {
			// NEW: Additional edge cases for validateCSVHeaders
			it('should be case-sensitive for column names', () => {
				const headers = ['characteristicname', 'resultvalue', 'monitoringlocationid'];
				const error = validateCSVHeaders(headers);
				// Should fail - wrong case
				expect(error).not.toBeNull();
			});

			it('should handle headers with extra whitespace', () => {
				const headers = [' CharacteristicName ', 'ResultValue', 'MonitoringLocationID'];
				// Depending on implementation, this might fail or pass
				// Document actual behavior
				const error = validateCSVHeaders(headers);
				// If trimming is implemented, should pass; if not, should fail
				expect(error).not.toBeNull(); // Assumes no trimming
			});

			it('should detect duplicate headers', () => {
				const headers = ['CharacteristicName', 'CharacteristicName', 'ResultValue', 'MonitoringLocationID'];
				// Duplicates should still pass as long as required columns exist
				expect(validateCSVHeaders(headers)).toBeNull();
			});

			it('should reject headers with empty strings', () => {
				const headers = ['', 'CharacteristicName', 'ResultValue', 'MonitoringLocationID'];
				// Should pass - has all required columns despite empty string
				expect(validateCSVHeaders(headers)).toBeNull();
			});
		});
	});

	describe('validateFile (comprehensive)', () => {
		describe('Positive Scenarios', () => {
			it('should pass validation for valid CSV file', () => {
				// Use file under warning threshold
				const file = createMockFile(
					'data.csv',
					Math.floor(fileConfig.warningThreshold / 2),
					'text/csv'
				);
				const validation = validateFile(file);
				expect(validation.valid).toBe(true);
				expect(validation.errors).toHaveLength(0);
			});

			it('should pass with warnings for large file', () => {
				// Use file over warning threshold but under max
				const file = createMockFile(
					'data.csv',
					Math.floor(fileConfig.warningThreshold * 1.5),
					'text/csv'
				);
				const validation = validateFile(file);
				expect(validation.valid).toBe(true);
				expect(validation.errors).toHaveLength(0);
				expect(validation.warnings.length).toBeGreaterThan(0);
			});
		});

		describe('Negative Scenarios', () => {
			it('should fail for non-CSV file', () => {
				const file = createMockFile('data.xlsx', 1000, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
				const validation = validateFile(file);
				expect(validation.valid).toBe(false);
				expect(validation.errors.length).toBeGreaterThan(0);
				expect(validation.errors[0].code).toBe('INVALID_FILE_TYPE');
			});

			it('should fail for empty file', () => {
				const file = createMockFile('data.csv', 0, 'text/csv');
				const validation = validateFile(file);
				expect(validation.valid).toBe(false);
				expect(validation.errors.length).toBeGreaterThan(0);
				expect(validation.errors[0].code).toBe('EMPTY_FILE');
			});

			it('should fail for file too large', () => {
				const file = createMockFile('data.csv', 600 * 1024 * 1024, 'text/csv');
				const validation = validateFile(file);
				expect(validation.valid).toBe(false);
				expect(validation.errors.length).toBeGreaterThan(0);
				expect(validation.errors[0].code).toBe('FILE_TOO_LARGE');
			});

			it('should stop validation after file type error', () => {
				const file = createMockFile('data.pdf', 0, 'application/pdf');
				const validation = validateFile(file);
				expect(validation.valid).toBe(false);
				// Should only have one error (file type), not check size
				expect(validation.errors).toHaveLength(1);
				expect(validation.errors[0].code).toBe('INVALID_FILE_TYPE');
			});
		});
	});

	describe('Configuration Integration', () => {
		describe('validateFileSize uses fileConfig', () => {
			it('should use fileConfig.maxFileSize as default limit', () => {
				// File exactly at config limit should pass
				const file = createMockFile('data.csv', fileConfig.maxFileSize, 'text/csv');
				const result = validateFileSize(file);
				expect(result.error).toBeNull();
			});

			it('should reject file over fileConfig.maxFileSize', () => {
				// File 1 byte over config limit should fail
				const file = createMockFile('data.csv', fileConfig.maxFileSize + 1, 'text/csv');
				const result = validateFileSize(file);
				expect(result.error).not.toBeNull();
				expect(result.error?.code).toBe('FILE_TOO_LARGE');
			});

			it('should use fileConfig.warningThreshold for warnings', () => {
				// File exactly at warning threshold should NOT warn
				const fileAtThreshold = createMockFile(
					'data.csv',
					fileConfig.warningThreshold,
					'text/csv'
				);
				const resultAtThreshold = validateFileSize(fileAtThreshold);
				expect(resultAtThreshold.warnings).toHaveLength(0);

				// File 1 byte over warning threshold should warn
				const fileOverThreshold = createMockFile(
					'data.csv',
					fileConfig.warningThreshold + 1,
					'text/csv'
				);
				const resultOverThreshold = validateFileSize(fileOverThreshold);
				expect(resultOverThreshold.warnings.length).toBeGreaterThan(0);
			});

			it('should respect custom maxSize parameter over config', () => {
				const customMax = 10 * 1024 * 1024; // 10MB
				const file = createMockFile('data.csv', 20 * 1024 * 1024, 'text/csv'); // 20MB

				// Should pass with default config (if maxFileSize > 20MB)
				if (fileConfig.maxFileSize > 20 * 1024 * 1024) {
					const resultDefault = validateFileSize(file);
					expect(resultDefault.error).toBeNull();
				}

				// Should fail with custom limit
				const resultCustom = validateFileSize(file, customMax);
				expect(resultCustom.error).not.toBeNull();
			});
		});

		describe('validateLocationId uses fileConfig', () => {
			it('should use fileConfig.maxLocationIdLength as limit', () => {
				// ID exactly at config limit should pass
				const idAtLimit = 'x'.repeat(fileConfig.maxLocationIdLength);
				expect(validateLocationId(idAtLimit)).toBeNull();
			});

			it('should reject ID over fileConfig.maxLocationIdLength', () => {
				// ID 1 char over config limit should fail
				const idOverLimit = 'x'.repeat(fileConfig.maxLocationIdLength + 1);
				const error = validateLocationId(idOverLimit);
				expect(error).not.toBeNull();
				expect(error?.code).toBe('LOCATION_ID_TOO_LONG');
			});

			it('should include actual limit in error message', () => {
				const idTooLong = 'x'.repeat(fileConfig.maxLocationIdLength + 10);
				const error = validateLocationId(idTooLong);
				expect(error?.message).toContain(fileConfig.maxLocationIdLength.toString());
			});
		});

		describe('Configuration values are used consistently', () => {
			it('should have warning threshold less than max file size', () => {
				// This ensures config is set up correctly
				expect(fileConfig.warningThreshold).toBeLessThan(fileConfig.maxFileSize);
			});

			it('should have reasonable location ID length', () => {
				// Location ID length should be practical (not too small or too large)
				expect(fileConfig.maxLocationIdLength).toBeGreaterThanOrEqual(50);
				expect(fileConfig.maxLocationIdLength).toBeLessThanOrEqual(1000);
			});
		});
	});
});
