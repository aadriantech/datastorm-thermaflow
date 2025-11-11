/**
 * E2E Tests - Positive Scenarios
 *
 * Tests the happy path through the application:
 * - File upload
 * - Location ID input
 * - CSV processing
 * - Results display
 *
 * NOTE: Tests that require file upload are skipped in headless mode due to
 * Svelte 5 + Playwright compatibility issue. See GitHub Issue #5:
 * https://github.com/aadriantech/gordon-thermaflow/issues/5
 */

import { test, expect } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';
import { uploadFileAndWaitForScan } from './helpers';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test.describe('Positive Scenarios', () => {
	test.beforeEach(async ({ page }) => {
		await page.goto('/');
	});

	test('should display the main page correctly', async ({ page }) => {
		// Check page title
		await expect(page).toHaveTitle(/DataStream CSV Processor/);

		// Check main heading
		await expect(page.getByRole('heading', { name: /DataStream CSV Processor/i })).toBeVisible();

		// Check description
		await expect(page.getByText(/Calculate average water temperature/i)).toBeVisible();

		// Check upload section
		await expect(page.getByRole('heading', { name: /Upload & Configure/i })).toBeVisible();

		// Check info section
		await expect(page.getByRole('heading', { name: /About This Tool/i })).toBeVisible();
	});

	test.skip('should upload a valid CSV file', async ({ page }) => {
		// Upload file and wait for scan
		const filePath = path.join(__dirname, '../fixtures/valid-temperature.csv');
		await uploadFileAndWaitForScan(page, filePath);

		// Verify file was processed (location input is now visible)
		await expect(page.getByLabel(/Monitoring Location ID/i)).toBeVisible();

		// Verify no error messages
		await expect(page.getByRole('alert')).not.toBeVisible();
	});

	test.skip('should process valid CSV and display results', async ({ page }) => {
		// Upload file
		const filePath = path.join(__dirname, '../fixtures/valid-temperature.csv');
		await uploadFileAndWaitForScan(page, filePath);

		// Enter location ID
		const locationInput = page.getByLabel(/Monitoring Location ID/i);
		await locationInput.fill('Indian Bay D-IBS');

		// Click process button
		const processButton = page.getByRole('button', { name: /Calculate Average Temperature/i });
		await processButton.click();

		// Wait for processing to complete (should see results)
		await expect(page.getByText(/Processing Results/i)).toBeVisible({ timeout: 10000 });

		// Verify results are displayed
		// Average of 8.3, 9.1, 7.5, 8.8 = 8.425 = 8.43 (rounded)
		await expect(page.getByText('8.43')).toBeVisible();

		// Verify record count (4 matching temperature records)
		await expect(page.getByText(/4/)).toBeVisible();

		// Verify location ID is shown
		await expect(page.getByText('Indian Bay D-IBS')).toBeVisible();

		// Verify processing time is shown
		await expect(page.getByText(/Processing Time/i)).toBeVisible();

		// Verify file size is shown
		await expect(page.getByText(/File Size/i)).toBeVisible();
	});

	test.skip('should show progress bar during processing', async ({ page }) => {
		// Upload file
		const filePath = path.join(__dirname, '../fixtures/valid-temperature.csv');
		const fileInput = page.locator('input[type="file"]');
		await fileInput.setInputFiles(filePath);

		// Enter location ID
		await page.getByLabel(/Monitoring Location ID/i).fill('Indian Bay D-IBS');

		// Click process button
		await page.getByRole('button', { name: /Calculate Average Temperature/i }).click();

		// Check for progress indication (button text changes or progress bar appears)
		await expect(page.getByText(/Processing/i)).toBeVisible();
	});

	test.skip('should handle location ID with special characters', async ({ page }) => {
		// Upload file
		const filePath = path.join(__dirname, '../fixtures/valid-temperature.csv');
		await page.locator('input[type="file"]').setInputFiles(filePath);

		// Enter location ID with special characters (apostrophe)
		await page.getByLabel(/Monitoring Location ID/i).fill("Jim's Steady");

		// Should not show validation error
		await expect(page.getByRole('alert')).not.toBeVisible();

		// Button should be enabled
		await expect(page.getByRole('button', { name: /Calculate Average Temperature/i })).toBeEnabled();
	});

	test.skip('should allow resetting and uploading a new file', async ({ page }) => {
		// Upload first file
		const filePath = path.join(__dirname, '../fixtures/valid-temperature.csv');
		await page.locator('input[type="file"]').setInputFiles(filePath);
		await page.getByLabel(/Monitoring Location ID/i).fill('Indian Bay D-IBS');

		// Process it
		await page.getByRole('button', { name: /Calculate Average Temperature/i }).click();

		// Wait for results
		await expect(page.getByText(/Processing Results/i)).toBeVisible({ timeout: 10000 });

		// Click reset button
		const resetButton = page.getByRole('button', { name: /Reset/i });
		await resetButton.click();

		// Verify form is cleared
		await expect(page.getByText('valid-temperature.csv')).not.toBeVisible();

		// Verify results are cleared
		await expect(page.getByText(/Processing Results/i)).not.toBeVisible();

		// Verify can upload new file
		await page.locator('input[type="file"]').setInputFiles(filePath);
		await expect(page.getByText('valid-temperature.csv')).toBeVisible();
	});

	test.skip('should handle Enter key in location input', async ({ page }) => {
		// Upload file
		const filePath = path.join(__dirname, '../fixtures/valid-temperature.csv');
		await page.locator('input[type="file"]').setInputFiles(filePath);

		// Enter location ID and press Enter
		const locationInput = page.getByLabel(/Monitoring Location ID/i);
		await locationInput.fill('Indian Bay D-IBS');
		await locationInput.press('Enter');

		// Should start processing (same as clicking button)
		await expect(page.getByText(/Processing/i)).toBeVisible();
	});

	test.skip('should dismiss warning messages', async ({ page }) => {
		// Create a large file warning scenario would require a >100MB file
		// For now, test the dismiss functionality works
		// This will be tested if warnings appear during normal operation

		// Upload file
		const filePath = path.join(__dirname, '../fixtures/valid-temperature.csv');
		await page.locator('input[type="file"]').setInputFiles(filePath);

		// Any warnings that appear should be dismissible
		const alerts = page.locator('[role="alert"]');
		const count = await alerts.count();

		// If there are any alerts, they should have dismiss buttons
		for (let i = 0; i < count; i++) {
			const alert = alerts.nth(i);
			const dismissButton = alert.getByRole('button', { name: /dismiss/i });

			if (await dismissButton.isVisible()) {
				await dismissButton.click();
				await expect(alert).not.toBeVisible();
			}
		}
	});

	test.skip('should show correct file size format', async ({ page }) => {
		// Upload file
		const filePath = path.join(__dirname, '../fixtures/valid-temperature.csv');
		await page.locator('input[type="file"]').setInputFiles(filePath);

		// File size should be displayed in readable format (KB, MB, etc.)
		// The test file is small, so should show in Bytes or KB
		await expect(page.getByText(/Bytes|KB/)).toBeVisible();
	});

	test.skip('should filter by location ID correctly', async ({ page }) => {
		// Upload file (contains data for "Indian Bay D-IBS" and "Different Location")
		const filePath = path.join(__dirname, '../fixtures/valid-temperature.csv');
		await page.locator('input[type="file"]').setInputFiles(filePath);

		// Filter by "Different Location"
		await page.getByLabel(/Monitoring Location ID/i).fill('Different Location');
		await page.getByRole('button', { name: /Calculate Average Temperature/i }).click();

		// Wait for results
		await expect(page.getByText(/Processing Results/i)).toBeVisible({ timeout: 10000 });

		// Should show results for Different Location (1 record with temp 12.5)
		await expect(page.getByText('12.50')).toBeVisible();

		// Should show count of 1
		await expect(page.getByText('1')).toBeVisible();
	});
});
