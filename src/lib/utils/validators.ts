/**
 * Validation Utilities
 *
 * This module provides validation functions for files, CSV structure,
 * and user inputs. All functions are pure and return detailed validation
 * results with user-friendly error messages.
 *
 * These validations help ensure data quality and provide clear feedback
 * to users before expensive processing operations begin.
 */

import type { FileValidation, ValidationError } from '$lib/types';
import { fileConfig } from '../config';

/**
 * Validates that a file is a CSV file based on its MIME type and extension.
 *
 * @param {File} file - The file to validate
 * @returns {ValidationError | null} A validation error if invalid, null if valid
 *
 * @example
 * const error = validateFileType(myFile);
 * if (error) {
 *   console.error(error.message);
 * }
 *
 * @complexity
 * Time: O(1)
 * Space: O(1)
 */
export function validateFileType(file: File): ValidationError | null {
	const validMimeTypes = [
		'text/csv',
		'application/csv',
		'text/plain',
		'application/vnd.ms-excel'
	];
	const validExtensions = ['.csv', '.txt'];

	const fileName = file.name.toLowerCase();
	const hasValidExtension = validExtensions.some((ext) => fileName.endsWith(ext));
	const hasValidMimeType = validMimeTypes.includes(file.type);

	if (!hasValidExtension && !hasValidMimeType) {
		return {
			field: 'file',
			message: 'Please upload a CSV file (.csv extension)',
			code: 'INVALID_FILE_TYPE'
		};
	}

	return null;
}

/**
 * Validates the file size and provides warnings for large files.
 *
 * @param {File} file - The file to validate
 * @param {number} [maxSize=524288000] - Maximum file size in bytes (default: 500MB)
 * @returns {Object} Validation result with warnings for large files
 *
 * @example
 * const result = validateFileSize(myFile);
 * if (result.error) {
 *   console.error(result.error.message);
 * }
 * result.warnings.forEach(w => console.warn(w));
 *
 * @complexity
 * Time: O(1)
 * Space: O(1)
 */
export function validateFileSize(
	file: File,
	maxSize: number = fileConfig.maxFileSize
): { error: ValidationError | null; warnings: string[] } {
	const warnings: string[] = [];

	// Check if file is empty
	if (file.size === 0) {
		return {
			error: {
				field: 'file',
				message: 'The file is empty. Please upload a file with data.',
				code: 'EMPTY_FILE'
			},
			warnings
		};
	}

	// Check if file exceeds maximum size
	if (file.size > maxSize) {
		return {
			error: {
				field: 'file',
				message: `File size (${formatBytes(file.size)}) exceeds maximum allowed size (${formatBytes(maxSize)}).`,
				code: 'FILE_TOO_LARGE'
			},
			warnings
		};
	}

	// Warning for large files (configurable threshold)
	if (file.size > fileConfig.warningThreshold) {
		warnings.push(`Large file detected (${formatBytes(file.size)}). Processing may take a moment.`);
	}

	return { error: null, warnings };
}

/**
 * Validates that a MonitoringLocationID is provided and non-empty.
 *
 * @param {string} locationId - The location ID to validate
 * @returns {ValidationError | null} A validation error if invalid, null if valid
 *
 * @example
 * const error = validateLocationId("Indian Bay D-IBS");
 * if (error) {
 *   console.error(error.message);
 * }
 *
 * @complexity
 * Time: O(1)
 * Space: O(1)
 */
export function validateLocationId(locationId: string): ValidationError | null {
	if (!locationId || locationId.trim() === '') {
		return {
			field: 'locationId',
			message: 'Please enter a Monitoring Location ID.',
			code: 'MISSING_LOCATION_ID'
		};
	}

	// Check for reasonable length (configurable)
	if (locationId.trim().length > fileConfig.maxLocationIdLength) {
		return {
			field: 'locationId',
			message: `Location ID is too long (maximum ${fileConfig.maxLocationIdLength} characters). Please check your input.`,
			code: 'LOCATION_ID_TOO_LONG'
		};
	}

	return null;
}

/**
 * Validates CSV headers to ensure required columns are present.
 *
 * @param {string[]} headers - Array of column headers from the CSV
 * @returns {ValidationError | null} A validation error if required columns are missing
 *
 * @example
 * const error = validateCSVHeaders(["CharacteristicName", "ResultValue", "MonitoringLocationID"]);
 * if (error) {
 *   console.error(error.message);
 * }
 *
 * @complexity
 * Time: O(n) where n is the number of headers
 * Space: O(1)
 */
export function validateCSVHeaders(headers: string[]): ValidationError | null {
	const requiredColumns = ['CharacteristicName', 'ResultValue', 'MonitoringLocationID'];

	const missingColumns = requiredColumns.filter((col) => !headers.includes(col));

	if (missingColumns.length > 0) {
		return {
			field: 'csv',
			message: `The CSV file is missing required columns: ${missingColumns.join(', ')}. Please ensure the file is in DataStream format.`,
			code: 'MISSING_REQUIRED_COLUMNS'
		};
	}

	return null;
}

/**
 * Performs comprehensive file validation including type, size, and provides warnings.
 *
 * @param {File} file - The file to validate
 * @returns {FileValidation} Complete validation result with errors and warnings
 *
 * @example
 * const validation = validateFile(myFile);
 * if (!validation.valid) {
 *   validation.errors.forEach(e => console.error(e.message));
 * }
 * validation.warnings.forEach(w => console.warn(w));
 *
 * @complexity
 * Time: O(1)
 * Space: O(1)
 */
export function validateFile(file: File): FileValidation {
	const errors: ValidationError[] = [];
	const warnings: string[] = [];

	// Validate file type
	const typeError = validateFileType(file);
	if (typeError) {
		errors.push(typeError);
		// If file type is wrong, don't continue with other validations
		return { valid: false, errors, warnings };
	}

	// Validate file size
	const sizeValidation = validateFileSize(file);
	if (sizeValidation.error) {
		errors.push(sizeValidation.error);
	}
	warnings.push(...sizeValidation.warnings);

	return {
		valid: errors.length === 0,
		errors,
		warnings
	};
}

/**
 * Helper function to format bytes into human-readable format.
 *
 * @param {number} bytes - The number of bytes
 * @returns {string} Formatted string (e.g., "1.5 MB")
 * @private
 */
function formatBytes(bytes: number): string {
	if (bytes === 0) return '0 Bytes';
	const k = 1024;
	const sizes = ['Bytes', 'KB', 'MB', 'GB'];
	const i = Math.floor(Math.log(bytes) / Math.log(k));
	return Math.round((bytes / Math.pow(k, i)) * 10) / 10 + ' ' + sizes[i];
}
