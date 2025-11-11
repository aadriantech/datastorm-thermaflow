/**
 * E2E Test Helpers
 *
 * Reusable utility functions for Playwright E2E tests.
 * These helpers encapsulate common patterns and provide reliable waiting strategies.
 */

import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';

/**
 * Uploads a file and waits for the location scanning process to complete.
 *
 * This helper handles the async nature of file upload and location scanning:
 * 1. Uploads the file via file input
 * 2. Optionally waits for scanning indicator to appear
 * 3. Waits for scanning to complete (indicator disappears)
 * 4. Waits for location input to be visible and ready
 *
 * @param page - Playwright Page object
 * @param filePath - Absolute path to the CSV file to upload
 * @param waitForLocationInput - Whether to wait for location input visibility (default: true)
 * @param timeout - Maximum time to wait for operations (default: 15000ms)
 *
 * @example
 * ```typescript
 * await uploadFileAndWaitForScan(page, filePath);
 * // Location input is now ready for interaction
 * ```
 */
export async function uploadFileAndWaitForScan(
	page: Page,
	filePath: string,
	waitForLocationInput: boolean = true,
	timeout: number = 15000
) {
	// Upload file
	const fileInput = page.locator('input[type="file"]');
	await fileInput.setInputFiles(filePath);

	// Try to wait for scanning text to appear (may be too fast to catch)
	// This is optional and we don't fail if we miss it
	await page
		.waitForSelector('text=/Scanning for locations/i', {
			timeout: 2000
		})
		.catch(() => {
			// Scanning was too fast or already completed
		});

	// Wait for scanning to complete (scanning text disappears)
	// OR wait for location input to appear (whichever comes first)
	await Promise.race([
		page.waitForSelector('text=/Scanning for locations/i', {
			state: 'hidden',
			timeout
		}),
		page.getByLabel(/Monitoring Location ID/i).waitFor({ timeout })
	]).catch(() => {
		// If both fail, continue - location input check below will catch issues
	});

	// Wait for location input to be visible
	if (waitForLocationInput) {
		await expect(page.getByLabel(/Monitoring Location ID/i)).toBeVisible({
			timeout: 20000
		});
	}
}

/**
 * Waits for an element to be visible with a custom timeout.
 *
 * @param page - Playwright Page object
 * @param selector - CSS selector or text selector
 * @param timeout - Maximum time to wait (default: 10000ms)
 */
export async function waitForElement(
	page: Page,
	selector: string,
	timeout: number = 10000
) {
	await page.waitForSelector(selector, { state: 'visible', timeout });
}

/**
 * Waits for processing to complete by watching for results or error messages.
 *
 * @param page - Playwright Page object
 * @param timeout - Maximum time to wait (default: 30000ms)
 */
export async function waitForProcessingComplete(
	page: Page,
	timeout: number = 30000
) {
	// Wait for either results or error to appear
	await Promise.race([
		page.waitForSelector('text=/Processing Results/i', { timeout }),
		page.waitForSelector('role=alert', { timeout }),
		page.waitForSelector('text=/Average Temperature/i', { timeout })
	]);
}

/**
 * Checks if an element exists on the page without throwing.
 *
 * @param page - Playwright Page object
 * @param selector - CSS selector or locator
 * @returns Promise<boolean> - true if element exists and is visible
 */
export async function elementExists(page: Page, selector: string): Promise<boolean> {
	try {
		const element = page.locator(selector);
		return await element.isVisible({ timeout: 1000 });
	} catch {
		return false;
	}
}

/**
 * Fills a location input (handles both select dropdown and text input).
 *
 * @param page - Playwright Page object
 * @param locationId - Location ID to enter/select
 */
export async function fillLocationInput(page: Page, locationId: string) {
	// Check if we have a dropdown or text input
	const hasDropdown = await elementExists(page, 'select#location-select');

	if (hasDropdown) {
		// Use dropdown
		await page.locator('select#location-select').selectOption(locationId);
	} else {
		// Use text input
		await page.getByLabel(/Monitoring Location ID/i).fill(locationId);
	}
}

/**
 * Uploads a file, waits for scan, and fills location input.
 * Complete workflow helper for most test scenarios.
 *
 * @param page - Playwright Page object
 * @param filePath - Absolute path to CSV file
 * @param locationId - Location ID to select/enter
 */
export async function setupFileAndLocation(
	page: Page,
	filePath: string,
	locationId: string
) {
	await uploadFileAndWaitForScan(page, filePath);
	await fillLocationInput(page, locationId);
}
