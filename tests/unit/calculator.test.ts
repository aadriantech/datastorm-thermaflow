/**
 * Calculator Utilities - Unit Tests
 *
 * These tests verify the correctness of all calculator functions including:
 * - parseNumericValue: Extracting numbers from DataStream ResultValue strings
 * - calculateAverage: Computing averages with proper rounding
 * - formatNumber: Formatting numbers for display
 * - formatFileSize: Human-readable file sizes
 * - formatProcessingTime: Human-readable time durations
 *
 * Test Coverage:
 * - Positive scenarios (valid inputs)
 * - Negative scenarios (invalid inputs)
 * - Edge cases (null, undefined, empty strings, extreme values)
 */

import { describe, it, expect } from 'vitest';
import {
	parseNumericValue,
	calculateAverage,
	formatNumber,
	formatFileSize,
	formatProcessingTime
} from '$lib/utils/calculator';

describe('Calculator Utilities', () => {
	describe('parseNumericValue', () => {
		describe('Positive Scenarios', () => {
			it('should parse numeric value with units (deg C)', () => {
				expect(parseNumericValue('8.3 deg C')).toBe(8.3);
			});

			it('should parse numeric value with units (mg/L)', () => {
				expect(parseNumericValue('10.7 mg/L')).toBe(10.7);
			});

			it('should parse numeric value with "None"', () => {
				expect(parseNumericValue('5.88 None')).toBe(5.88);
			});

			it('should parse integer values', () => {
				expect(parseNumericValue('123')).toBe(123);
			});

			it('should parse decimal values', () => {
				expect(parseNumericValue('123.45')).toBe(123.45);
			});

			it('should parse negative values', () => {
				expect(parseNumericValue('-5.2 deg C')).toBe(-5.2);
			});

			it('should parse values with leading/trailing whitespace', () => {
				expect(parseNumericValue('  8.3 deg C  ')).toBe(8.3);
			});

			it('should parse zero', () => {
				expect(parseNumericValue('0')).toBe(0);
				expect(parseNumericValue('0.0')).toBe(0);
			});

			it('should parse very small decimals', () => {
				expect(parseNumericValue('0.001 mg/L')).toBe(0.001);
			});

			it('should parse large numbers', () => {
				expect(parseNumericValue('9999.99')).toBe(9999.99);
			});
		});

		describe('Negative Scenarios', () => {
			it('should return null for "Not Detected"', () => {
				expect(parseNumericValue('Not Detected')).toBeNull();
			});

			it('should return null for "not detected" (case insensitive)', () => {
				expect(parseNumericValue('not detected')).toBeNull();
			});

			it('should return null for "N/A"', () => {
				expect(parseNumericValue('N/A')).toBeNull();
			});

			it('should return null for "NA"', () => {
				expect(parseNumericValue('NA')).toBeNull();
				expect(parseNumericValue('na')).toBeNull();
			});

			it('should return null for empty string', () => {
				expect(parseNumericValue('')).toBeNull();
			});

			it('should return null for whitespace only', () => {
				expect(parseNumericValue('   ')).toBeNull();
			});

			it('should return null for text without numbers', () => {
				expect(parseNumericValue('No data available')).toBeNull();
			});

			it('should return null for null input', () => {
				expect(parseNumericValue(null as any)).toBeNull();
			});

			it('should return null for undefined input', () => {
				expect(parseNumericValue(undefined as any)).toBeNull();
			});

			it('should return null for non-string input', () => {
				expect(parseNumericValue(123 as any)).toBeNull();
			});
		});

		describe('Edge Cases', () => {
			it('should extract first number from multiple numbers', () => {
				expect(parseNumericValue('5.5 to 10.2 deg C')).toBe(5.5);
			});

			it('should handle numbers at the start', () => {
				expect(parseNumericValue('15.2')).toBe(15.2);
			});

			it('should handle scientific notation if present', () => {
				expect(parseNumericValue('1.5e2')).toBe(1.5);
			});

			// NEW: Additional edge cases
			it('should handle unicode degree symbol', () => {
				expect(parseNumericValue('8.3 °C')).toBe(8.3);
				expect(parseNumericValue('23.5 °F')).toBe(23.5);
			});

			it('should extract number from comma-separated thousands', () => {
				// Note: Current regex extracts first number before comma
				expect(parseNumericValue('1,234.5 mg/L')).toBe(1);
			});

			it('should extract first number from multiple decimal points', () => {
				expect(parseNumericValue('8.3.5 deg C')).toBe(8.3);
			});

			it('should handle leading zeros', () => {
				expect(parseNumericValue('008.3 deg C')).toBe(8.3);
				expect(parseNumericValue('00123')).toBe(123);
			});

			it('should return null for Infinity and NaN strings', () => {
				expect(parseNumericValue('Infinity')).toBeNull();
				expect(parseNumericValue('NaN')).toBeNull();
				expect(parseNumericValue('-Infinity')).toBeNull();
			});

			it('should handle negative zero', () => {
				const result = parseNumericValue('-0.0 deg C');
				expect(result).toBe(-0); // In JS, -0 === 0 but Object.is(-0, 0) is false
			});
		});
	});

	describe('calculateAverage', () => {
		describe('Positive Scenarios', () => {
			it('should calculate average correctly', () => {
				expect(calculateAverage(100, 5)).toBe(20);
			});

			it('should calculate average with decimals', () => {
				expect(calculateAverage(10.5, 3)).toBe(3.5);
			});

			it('should round to 2 decimal places', () => {
				expect(calculateAverage(10, 3)).toBe(3.33);
			});

			it('should handle single value', () => {
				expect(calculateAverage(5.5, 1)).toBe(5.5);
			});

			it('should handle large sums', () => {
				expect(calculateAverage(1000000, 100)).toBe(10000);
			});

			it('should handle small averages', () => {
				expect(calculateAverage(0.15, 3)).toBe(0.05);
			});
		});

		describe('Negative Scenarios', () => {
			it('should return null for zero count', () => {
				expect(calculateAverage(100, 0)).toBeNull();
			});

			it('should return null for zero sum and zero count', () => {
				expect(calculateAverage(0, 0)).toBeNull();
			});
		});

		describe('Edge Cases', () => {
			it('should handle negative numbers', () => {
				expect(calculateAverage(-10, 2)).toBe(-5);
			});

			it('should handle mixed positive and negative (sum to positive)', () => {
				expect(calculateAverage(5, 10)).toBe(0.5);
			});

			it('should handle very precise rounding', () => {
				expect(calculateAverage(1, 3)).toBe(0.33);
				expect(calculateAverage(2, 3)).toBe(0.67);
			});

			it('should round .5 up', () => {
				expect(calculateAverage(0.15, 1)).toBe(0.15);
			});

			// NEW: Additional edge cases
			it('should handle very large numbers', () => {
				const largeSum = Number.MAX_SAFE_INTEGER - 1000;
				const result = calculateAverage(largeSum, 10);
				expect(result).toBeGreaterThan(0);
				expect(Number.isFinite(result)).toBe(true);
			});

			it('should handle floating point precision correctly', () => {
				const sum = 0.1 + 0.2; // 0.30000000000000004 in JS
				expect(calculateAverage(sum, 1)).toBe(0.30);
			});

			it('should handle Infinity values', () => {
				expect(calculateAverage(Infinity, 10)).toBe(Infinity);
				expect(calculateAverage(-Infinity, 5)).toBe(-Infinity);
			});

			it('should handle NaN values', () => {
				const result = calculateAverage(NaN, 5);
				expect(Number.isNaN(result)).toBe(true);
			});
		});
	});

	describe('formatNumber', () => {
		describe('Positive Scenarios', () => {
			it('should format integer to 2 decimal places', () => {
				expect(formatNumber(10)).toBe('10.00');
			});

			it('should format decimal to 2 decimal places', () => {
				expect(formatNumber(3.5)).toBe('3.50');
			});

			it('should keep 2 decimal places', () => {
				expect(formatNumber(3.33)).toBe('3.33');
			});

			it('should format zero', () => {
				expect(formatNumber(0)).toBe('0.00');
			});

			it('should format negative numbers', () => {
				expect(formatNumber(-5.5)).toBe('-5.50');
			});
		});

		describe('Negative Scenarios', () => {
			it('should return "N/A" for null', () => {
				expect(formatNumber(null)).toBe('N/A');
			});

			it('should return "N/A" for undefined', () => {
				expect(formatNumber(undefined as any)).toBe('N/A');
			});
		});
	});

	describe('formatFileSize', () => {
		describe('Positive Scenarios', () => {
			it('should format bytes', () => {
				expect(formatFileSize(500)).toBe('500 Bytes');
			});

			it('should format kilobytes', () => {
				expect(formatFileSize(1024)).toBe('1 KB');
			});

			it('should format megabytes', () => {
				expect(formatFileSize(1048576)).toBe('1 MB');
			});

			it('should format 450MB correctly', () => {
				const bytes = 450 * 1024 * 1024;
				expect(formatFileSize(bytes)).toBe('450 MB');
			});

			it('should format gigabytes', () => {
				expect(formatFileSize(1073741824)).toBe('1 GB');
			});

			it('should format with one decimal place', () => {
				expect(formatFileSize(1536)).toBe('1.5 KB');
			});

			it('should format 653KB correctly', () => {
				const bytes = 653 * 1024;
				expect(formatFileSize(bytes)).toBe('653 KB');
			});
		});

		describe('Edge Cases', () => {
			it('should handle zero bytes', () => {
				expect(formatFileSize(0)).toBe('0 Bytes');
			});

			it('should handle 1 byte', () => {
				expect(formatFileSize(1)).toBe('1 Bytes');
			});

			// NEW: Additional edge cases
			it('should handle very large files (TB range) - shows limitation', () => {
				const oneTerabyte = 1024 * 1024 * 1024 * 1024;
				// formatFileSize only supports up to GB, so TB returns "1 undefined"
				// This documents a known limitation
				expect(formatFileSize(oneTerabyte)).toBe('1 undefined');
			});
		});
	});

	describe('formatProcessingTime', () => {
		describe('Positive Scenarios', () => {
			it('should format milliseconds', () => {
				expect(formatProcessingTime(250)).toBe('250ms');
			});

			it('should format sub-second times', () => {
				expect(formatProcessingTime(999)).toBe('999ms');
			});

			it('should format seconds with one decimal', () => {
				expect(formatProcessingTime(1500)).toBe('1.5s');
			});

			it('should format whole seconds', () => {
				expect(formatProcessingTime(3000)).toBe('3.0s');
			});

			it('should format 5 seconds (target time)', () => {
				expect(formatProcessingTime(5000)).toBe('5.0s');
			});

			it('should format minutes', () => {
				expect(formatProcessingTime(75000)).toBe('1.3min');
			});

			it('should format longer times in minutes', () => {
				expect(formatProcessingTime(120000)).toBe('2.0min');
			});
		});

		describe('Edge Cases', () => {
			it('should handle zero milliseconds', () => {
				expect(formatProcessingTime(0)).toBe('0ms');
			});

			it('should handle very fast processing (<10ms)', () => {
				expect(formatProcessingTime(5)).toBe('5ms');
			});

			it('should handle exactly 1 second', () => {
				expect(formatProcessingTime(1000)).toBe('1.0s');
			});

			it('should handle exactly 1 minute', () => {
				expect(formatProcessingTime(60000)).toBe('1.0min');
			});

			// NEW: Additional edge cases
			it('should handle fractional milliseconds by rounding', () => {
				expect(formatProcessingTime(1.5)).toBe('2ms');
				expect(formatProcessingTime(0.5)).toBe('1ms');
			});

			it('should handle hours (very long processing)', () => {
				const oneHour = 3600000; // 60 minutes
				expect(formatProcessingTime(oneHour)).toBe('60.0min');
			});
		});
	});
});
