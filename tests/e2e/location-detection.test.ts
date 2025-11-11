/**
 * E2E Tests - Location ID Auto-Detection
 *
 * Tests the automatic location ID detection feature:
 * - File upload triggers scan
 * - Location IDs are detected and displayed
 * - Dropdown is populated with discovered locations
 * - Manual input fallback works
 * - Progress indication during scan
 *
 * NOTE: Tests that require file upload are skipped in headless mode due to
 * Svelte 5 + Playwright compatibility issue. See GitHub Issue #5:
 * https://github.com/aadriantech/gordon-thermaflow/issues/5
 */

import { test, expect } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';
import { uploadFileAndWaitForScan, fillLocationInput, elementExists } from './helpers';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test.describe('Location ID Auto-Detection', () => {
	test.beforeEach(async ({ page }) => {
		await page.goto('/');
	});

	test.skip('should auto-detect location IDs on file upload', async ({ page }) => {
		// Upload file and wait for scan to complete
		const filePath = path.join(__dirname, '../fixtures/valid-temperature.csv');
		await uploadFileAndWaitForScan(page, filePath);

		// Check that location input exists
		const locationInput = page.getByLabel(/Monitoring Location ID/i);
		await expect(locationInput).toBeVisible();
	});

	test.skip('should show scanning progress during location detection', async ({ page }) => {
		// Upload a file
		const filePath = path.join(__dirname, '../fixtures/valid-temperature.csv');
		await uploadFileAndWaitForScan(page, filePath);

		// After scan, should show location input
		await expect(page.getByLabel(/Monitoring Location ID/i)).toBeVisible();
	});

	test.skip('should populate dropdown with detected locations', async ({ page }) => {
		// Upload file with known locations and wait for scan
		const filePath = path.join(__dirname, '../fixtures/valid-temperature.csv');
		await uploadFileAndWaitForScan(page, filePath);

		// Check if we have a select element (dropdown) or input
		const locationSelect = page.locator('select#location-select');
		const hasDropdown = await elementExists(page, 'select#location-select');

		if (hasDropdown) {
			// If dropdown exists, verify it has options
			const options = await locationSelect.locator('option').count();
			expect(options).toBeGreaterThan(1); // At least the placeholder + 1 location
		}
	});

	test.skip('should allow selecting location from dropdown', async ({ page }) => {
		// Upload file
		const filePath = path.join(__dirname, '../fixtures/valid-temperature.csv');
		await uploadFileAndWaitForScan(page, filePath);


		// Try to select from dropdown if it exists
		const locationSelect = page.locator('select#location-select');
		const hasDropdown = await elementExists(page, 'select#location-select');

		if (hasDropdown) {
			// Select the first actual location (not the placeholder)
			await locationSelect.selectOption({ index: 1 });

			// Verify a location was selected
			const selectedValue = await locationSelect.inputValue();
			expect(selectedValue).toBeTruthy();
			expect(selectedValue).not.toBe('');
		}
	});

	test.skip('should process CSV after selecting detected location', async ({ page }) => {
		// Upload file
		const filePath = path.join(__dirname, '../fixtures/valid-temperature.csv');
		await uploadFileAndWaitForScan(page, filePath);


		// Check for dropdown or input
		const locationSelect = page.locator('select#location-select');
		const locationInput = page.locator('input#location-input');

		const hasDropdown = await elementExists(page, 'select#location-select');
		const hasInput = await locationInput.isVisible().catch(() => false);

		if (hasDropdown) {
			// Select from dropdown
			await locationSelect.selectOption({ index: 1 });
		} else if (hasInput) {
			// Manual input
			await locationInput.fill('Indian Bay D-IBS');
		}

		// Click process
		const processButton = page.getByRole('button', { name: /Calculate Average Temperature/i });
		await processButton.click();

		// Wait for results
		await expect(page.getByText(/Processing Results/i)).toBeVisible({ timeout: 10000 });

		// Verify results displayed
		await expect(page.getByText(/Average Temperature/i)).toBeVisible();
	});

	test.skip('should show location count after scan', async ({ page }) => {
		// Upload file
		const filePath = path.join(__dirname, '../fixtures/valid-temperature.csv');
		await uploadFileAndWaitForScan(page, filePath);


		// Look for text indicating number of locations found
		// This might be in a help text or info message
		const locationInfo = page.getByText(/location/i);
		await expect(locationInfo.first()).toBeVisible();
	});

	test.skip('should handle file with single location', async ({ page }) => {
		// For this test, we'll use the same fixture but the implementation should work
		const filePath = path.join(__dirname, '../fixtures/valid-temperature.csv');
		await uploadFileAndWaitForScan(page, filePath);


		// Should still show location input/select
		const locationInput = page.getByLabel(/Monitoring Location ID/i);
		await expect(locationInput).toBeVisible();
	});

	test.skip('should allow manual input if scan finds no locations', async ({ page }) => {
		// Upload file
		const filePath = path.join(__dirname, '../fixtures/valid-temperature.csv');
		await uploadFileAndWaitForScan(page, filePath);


		// Manual input should be available
		const locationInput = page.locator('input#location-input, select#location-select');
		await expect(locationInput.first()).toBeVisible();
	});

	test.skip('should clear previous locations when new file uploaded', async ({ page }) => {
		// Upload first file
		const filePath1 = path.join(__dirname, '../fixtures/valid-temperature.csv');
		const fileInput = page.locator('input[type="file"]');
		await fileInput.setInputFiles(filePath1);


		// Upload second file
		await fileInput.setInputFiles(filePath1);

		// Wait for new scan
		await page.waitForTimeout(2000);

		// Should show fresh location data
		const locationInput = page.getByLabel(/Monitoring Location ID/i);
		await expect(locationInput).toBeVisible();
	});

	test.skip('should disable controls during scanning', async ({ page }) => {
		// Upload file
		const filePath = path.join(__dirname, '../fixtures/valid-temperature.csv');
		await uploadFileAndWaitForScan(page, filePath);

		// Immediately check if process button is disabled
		// (May be too fast to catch, but worth testing)
		const processButton = page.getByRole('button', { name: /Calculate Average Temperature/i });

		// Button should be disabled during scan or after (no location selected yet)
		await page.waitForTimeout(100);

		// After scan completes, button state depends on whether location is selected
		await page.waitForTimeout(2000);
	});

	test.skip('should handle special characters in detected location IDs', async ({ page }) => {
		// Upload file with special character locations
		const filePath = path.join(__dirname, '../fixtures/valid-temperature.csv');
		await uploadFileAndWaitForScan(page, filePath);


		// If we have a dropdown with "Indian Bay D-IBS", it has a hyphen
		const locationSelect = page.locator('select#location-select');
		const hasDropdown = await elementExists(page, 'select#location-select');

		if (hasDropdown) {
			// Check that options exist (special characters should be preserved)
			const options = await locationSelect.locator('option').allTextContents();
			expect(options.length).toBeGreaterThan(1);
		}
	});

	test.skip('should reset location selection when file changes', async ({ page }) => {
		// Upload file
		const filePath = path.join(__dirname, '../fixtures/valid-temperature.csv');
		await uploadFileAndWaitForScan(page, filePath);


		// Select or input a location
		const locationSelect = page.locator('select#location-select');
		const locationInput = page.locator('input#location-input');

		const hasDropdown = await elementExists(page, 'select#location-select');

		if (hasDropdown) {
			await locationSelect.selectOption({ index: 1 });
			const selectedBefore = await locationSelect.inputValue();
			expect(selectedBefore).toBeTruthy();
		}

		// Upload new file
		const fileInput = page.locator('input[type="file"]');
		await fileInput.setInputFiles(filePath);

		// Wait for new scan
		await page.waitForTimeout(2000);

		// Location should be reset (empty or new first option)
		if (hasDropdown) {
			const selectedAfter = await locationSelect.inputValue();
			// Should be empty or back to placeholder
			expect(selectedAfter).toBe('');
		}
	});

	test.skip('should maintain accessibility during location detection', async ({ page }) => {
		// Upload file
		const filePath = path.join(__dirname, '../fixtures/valid-temperature.csv');
		await uploadFileAndWaitForScan(page, filePath);


		// Check that location input has proper label
		const locationInput = page.getByLabel(/Monitoring Location ID/i);
		await expect(locationInput).toBeVisible();

		// Check that it has required indicator if applicable
		const label = page.locator('label[for="location-select"], label[for="location-input"]');
		await expect(label.first()).toBeVisible();
	});
});
