/**
 * Calculator Utilities
 *
 * This module provides pure functions for parsing numeric values from
 * DataStream ResultValue strings and calculating averages.
 *
 * All functions are pure (no side effects) and can be used both in the
 * main thread and in Web Workers.
 *
 * Time Complexity: O(1) for all functions
 * Space Complexity: O(1) for all functions
 */

/**
 * Parses a numeric value from a DataStream ResultValue string.
 *
 * Handles various formats:
 * - "8.3 deg C" → 8.3
 * - "10.7 mg/L" → 10.7
 * - "5.88 None" → 5.88
 * - "Not Detected" → null
 * - "123" → 123
 * - "" → null
 * - "N/A" → null
 *
 * @param {string} resultValueString - The ResultValue string from the CSV
 * @returns {number | null} The extracted numeric value, or null if no valid number found
 *
 * @example
 * parseNumericValue("8.3 deg C")  // returns 8.3
 * parseNumericValue("Not Detected")  // returns null
 * parseNumericValue("10.7 mg/L")  // returns 10.7
 *
 * @complexity
 * Time: O(1) - regex match is constant time for small strings
 * Space: O(1) - no additional data structures created
 */
export function parseNumericValue(resultValueString: string): number | null {
	if (!resultValueString || typeof resultValueString !== 'string') {
		return null;
	}

	// Trim whitespace
	const trimmed = resultValueString.trim();

	// Check for common non-numeric values
	const nonNumericValues = ['not detected', 'n/a', 'na', 'none', ''];
	if (nonNumericValues.includes(trimmed.toLowerCase()) || trimmed === '') {
		return null;
	}

	// Extract the first numeric value (including decimals and negative numbers)
	// This regex matches: optional minus, digits, optional decimal point and more digits
	const match = trimmed.match(/-?\d+\.?\d*/);

	if (match) {
		const value = parseFloat(match[0]);
		// Check if it's a valid number
		return isNaN(value) ? null : value;
	}

	return null;
}

/**
 * Calculates the average from a sum and count.
 *
 * Handles edge cases:
 * - Returns null if count is 0 (avoid division by zero)
 * - Rounds result to 2 decimal places for display
 *
 * @param {number} sum - The sum of all values
 * @param {number} count - The number of values
 * @returns {number | null} The average rounded to 2 decimal places, or null if count is 0
 *
 * @example
 * calculateAverage(100, 5)  // returns 20.00
 * calculateAverage(0, 0)     // returns null
 * calculateAverage(10.5, 3)  // returns 3.50
 *
 * @complexity
 * Time: O(1) - simple arithmetic operation
 * Space: O(1) - no additional data structures
 */
export function calculateAverage(sum: number, count: number): number | null {
	if (count === 0) {
		return null;
	}

	const average = sum / count;

	// Round to 2 decimal places
	return Math.round(average * 100) / 100;
}

/**
 * Formats a number as a string with 2 decimal places.
 *
 * @param {number | null} value - The value to format
 * @returns {string} The formatted value or "N/A" if null
 *
 * @example
 * formatNumber(3.5)      // returns "3.50"
 * formatNumber(null)     // returns "N/A"
 * formatNumber(10)       // returns "10.00"
 *
 * @complexity
 * Time: O(1)
 * Space: O(1)
 */
export function formatNumber(value: number | null): string {
	if (value === null || value === undefined) {
		return 'N/A';
	}

	return value.toFixed(2);
}

/**
 * Formats a file size in bytes to a human-readable string.
 *
 * @param {number} bytes - The file size in bytes
 * @returns {string} The formatted file size (e.g., "1.5 MB", "450.2 MB", "2.3 KB")
 *
 * @example
 * formatFileSize(1024)              // returns "1.0 KB"
 * formatFileSize(1048576)           // returns "1.0 MB"
 * formatFileSize(471859200)         // returns "450.0 MB"
 *
 * @complexity
 * Time: O(1)
 * Space: O(1)
 */
export function formatFileSize(bytes: number): string {
	if (bytes === 0) return '0 Bytes';

	const k = 1024;
	const sizes = ['Bytes', 'KB', 'MB', 'GB'];
	const i = Math.floor(Math.log(bytes) / Math.log(k));

	return Math.round((bytes / Math.pow(k, i)) * 10) / 10 + ' ' + sizes[i];
}

/**
 * Formats processing time in milliseconds to a human-readable string.
 *
 * @param {number} ms - The time in milliseconds
 * @returns {string} The formatted time (e.g., "1.5s", "250ms", "1.2min")
 *
 * @example
 * formatProcessingTime(1500)    // returns "1.5s"
 * formatProcessingTime(250)     // returns "250ms"
 * formatProcessingTime(75000)   // returns "1.2min"
 *
 * @complexity
 * Time: O(1)
 * Space: O(1)
 */
export function formatProcessingTime(ms: number): string {
	if (ms < 1000) {
		return `${Math.round(ms)}ms`;
	} else if (ms < 60000) {
		return `${(ms / 1000).toFixed(1)}s`;
	} else {
		return `${(ms / 60000).toFixed(1)}min`;
	}
}

/**
 * Checks if the browser supports the Performance Memory API.
 *
 * Note: The performance.memory API is only available in Chrome/Edge (Chromium-based browsers).
 * Firefox and Safari do not support this API.
 *
 * @returns {boolean} True if performance.memory is available
 *
 * @example
 * if (hasMemoryAPI()) {
 *   const memory = captureMemorySnapshot();
 * }
 *
 * @complexity
 * Time: O(1)
 * Space: O(1)
 */
export function hasMemoryAPI(): boolean {
	return typeof performance !== 'undefined' && 'memory' in performance;
}

/**
 * Captures a memory snapshot using the Performance Memory API.
 *
 * Returns the current used JS heap size in bytes.
 * Only works in Chrome/Edge browsers.
 *
 * @returns {number | null} Memory usage in bytes, or null if API unavailable
 *
 * @example
 * const memoryBefore = captureMemorySnapshot();
 * // ... do some processing ...
 * const memoryAfter = captureMemorySnapshot();
 * const delta = calculateMemoryDelta(memoryBefore, memoryAfter);
 *
 * @complexity
 * Time: O(1)
 * Space: O(1)
 */
export function captureMemorySnapshot(): number | null {
	if (!hasMemoryAPI()) {
		return null;
	}

	try {
		// TypeScript doesn't know about performance.memory (Chrome/Edge only)
		const memory = (performance as typeof performance & { memory?: { usedJSHeapSize: number } }).memory;
		return memory?.usedJSHeapSize ?? null;
	} catch (error) {
		console.warn('Failed to capture memory snapshot:', error);
		return null;
	}
}

/**
 * Calculates the difference between two memory snapshots.
 *
 * @param {number | null} before - Memory snapshot before operation (bytes)
 * @param {number | null} after - Memory snapshot after operation (bytes)
 * @returns {number | null} Memory delta in bytes (always non-negative), or null if either input is null
 *
 * @example
 * const memoryBefore = captureMemorySnapshot();
 * await processData();
 * const memoryAfter = captureMemorySnapshot();
 * const memoryUsed = calculateMemoryDelta(memoryBefore, memoryAfter);
 *
 * @complexity
 * Time: O(1)
 * Space: O(1)
 */
export function calculateMemoryDelta(before: number | null, after: number | null): number | null {
	if (before === null || after === null) {
		return null;
	}

	// Return absolute value to ensure non-negative
	// (garbage collection can cause "after" to be less than "before")
	return Math.max(0, after - before);
}

/**
 * Formats memory size in bytes to megabytes with 2 decimal places.
 *
 * @param {number | null} bytes - Memory size in bytes
 * @returns {string} Formatted memory size (e.g., "12.45 MB") or "N/A" if null
 *
 * @example
 * formatMemorySize(13107200)     // returns "12.50 MB"
 * formatMemorySize(null)         // returns "N/A"
 * formatMemorySize(1048576)      // returns "1.00 MB"
 *
 * @complexity
 * Time: O(1)
 * Space: O(1)
 */
export function formatMemorySize(bytes: number | null): string {
	if (bytes === null || bytes === undefined) {
		return 'N/A';
	}

	const megabytes = bytes / 1024 / 1024;
	return `${megabytes.toFixed(2)} MB`;
}

/**
 * Converts bytes to megabytes.
 *
 * @param {number | null} bytes - Size in bytes
 * @returns {number | null} Size in megabytes, or null if input is null
 *
 * @example
 * bytesToMB(1048576)    // returns 1.0
 * bytesToMB(13107200)   // returns 12.5
 * bytesToMB(null)       // returns null
 *
 * @complexity
 * Time: O(1)
 * Space: O(1)
 */
export function bytesToMB(bytes: number | null): number | null {
	if (bytes === null || bytes === undefined) {
		return null;
	}

	return bytes / 1024 / 1024;
}
