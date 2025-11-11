/**
 * E2E Tests - Negative Scenarios
 *
 * Tests error handling and validation:
 * - Invalid file types
 * - Empty files
 * - Missing required columns
 * - Invalid location IDs
 * - No matching records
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

test.describe('Negative Scenarios', () => {
	test.beforeEach(async ({ page }) => {
		await page.goto('/');
	});

	test.skip('should reject non-CSV file', async ({ page }) => {
		// Try to upload a text file
		const filePath = path.join(__dirname, '../fixtures/invalid-format.txt');
		const fileInput = page.locator('input[type="file"]');
		await fileInput.setInputFiles(filePath);

		// Should show error message
		await expect(page.getByRole('alert')).toBeVisible();
		await expect(page.getByText(/CSV file/i)).toBeVisible();
	});

	test.skip('should reject empty file', async ({ page }) => {
		// Upload empty file
		const filePath = path.join(__dirname, '../fixtures/empty.csv');
		await page.locator('input[type="file"]').setInputFiles(filePath);

		// Should show error
		await expect(page.getByRole('alert')).toBeVisible();
		await expect(page.getByText(/empty/i)).toBeVisible();
	});

	test.skip('should show error for missing required columns', async ({ page }) => {
		// Upload CSV with missing columns and wait for scan
		const filePath = path.join(__dirname, '../fixtures/missing-columns.csv');
		await uploadFileAndWaitForScan(page, filePath);

		// Enter location ID
		await page.getByLabel(/Monitoring Location ID/i).fill('Test Location');

		// Try to process
		await page.getByRole('button', { name: /Calculate Average Temperature/i }).click();

		// Should show error about missing columns
		await expect(page.getByRole('alert')).toBeVisible({ timeout: 5000 });
		await expect(page.getByText(/required column|CharacteristicName|ResultValue|MonitoringLocationID/i)).toBeVisible();
	});

	test.skip('should validate empty location ID', async ({ page }) => {
		// Upload valid file
		const filePath = path.join(__dirname, '../fixtures/valid-temperature.csv');
		await page.locator('input[type="file"]').setInputFiles(filePath);

		// Leave location ID empty and try to process
		await page.getByRole('button', { name: /Calculate Average Temperature/i }).click();

		// Should show validation error
		await expect(page.getByText(/location.*required|enter.*location/i)).toBeVisible();

		// Button should be disabled
		await expect(page.getByRole('button', { name: /Calculate Average Temperature/i })).toBeDisabled();
	});

	test.skip('should validate very long location ID', async ({ page }) => {
		// Upload valid file
		const filePath = path.join(__dirname, '../fixtures/valid-temperature.csv');
		await page.locator('input[type="file"]').setInputFiles(filePath);

		// Enter very long location ID (>200 characters)
		const longId = 'A'.repeat(250);
		const locationInput = page.getByLabel(/Monitoring Location ID/i);
		await locationInput.fill(longId);

		// Try to process
		await page.getByRole('button', { name: /Calculate Average Temperature/i }).click();

		// Should show validation error
		await expect(page.getByText(/too long|200 character/i)).toBeVisible();
	});

	test.skip('should handle location ID with no matching records', async ({ page }) => {
		// Upload valid file
		const filePath = path.join(__dirname, '../fixtures/valid-temperature.csv');
		await page.locator('input[type="file"]').setInputFiles(filePath);

		// Enter location ID that doesn't exist in the file
		await page.getByLabel(/Monitoring Location ID/i).fill('Nonexistent Location');

		// Process
		await page.getByRole('button', { name: /Calculate Average Temperature/i }).click();

		// Wait for results
		await expect(page.getByText(/Processing Results/i)).toBeVisible({ timeout: 10000 });

		// Should show "No data found" or N/A
		await expect(page.getByText(/no.*data.*found|N\/A/i)).toBeVisible();

		// Should show 0 records
		await expect(page.getByText('0')).toBeVisible();
	});

	test.skip('should disable process button when no file is uploaded', async ({ page }) => {
		// Enter location ID but no file
		await page.getByLabel(/Monitoring Location ID/i).fill('Indian Bay D-IBS');

		// Process button should be disabled
		await expect(page.getByRole('button', { name: /Calculate Average Temperature/i })).toBeDisabled();
	});

	test.skip('should disable all inputs during processing', async ({ page }) => {
		// Upload file
		const filePath = path.join(__dirname, '../fixtures/valid-temperature.csv');
		await uploadFileAndWaitForScan(page, filePath);

		// Enter location ID
		await page.getByLabel(/Monitoring Location ID/i).fill('Indian Bay D-IBS');

		// Start processing
		await page.getByRole('button', { name: /Calculate Average Temperature/i }).click();

		// During processing, inputs should be disabled
		// (This test might be too fast for small files, but worth checking)
		const fileInputArea = page.locator('.border-dashed').first();

		// If processing is still happening, check disabled state
		if (await page.getByText(/Processing/i).isVisible()) {
			await expect(fileInputArea).toHaveClass(/opacity-50|cursor-not-allowed/);
		}
	});

	test.skip('should show error when file input is required', async ({ page }) => {
		// Try to process without uploading a file
		await page.getByLabel(/Monitoring Location ID/i).fill('Indian Bay D-IBS');

		// Button should be disabled
		const processButton = page.getByRole('button', { name: /Calculate Average Temperature/i });
		await expect(processButton).toBeDisabled();
	});

	test.skip('should handle whitespace-only location ID', async ({ page }) => {
		// Upload valid file
		const filePath = path.join(__dirname, '../fixtures/valid-temperature.csv');
		await page.locator('input[type="file"]').setInputFiles(filePath);

		// Enter whitespace-only location ID
		await page.getByLabel(/Monitoring Location ID/i).fill('   ');

		// Try to process
		await page.getByRole('button', { name: /Calculate Average Temperature/i }).click();

		// Should show validation error
		await expect(page.getByText(/required|empty/i)).toBeVisible();
	});

	test.skip('should clear error when fixing input', async ({ page }) => {
		// Trigger an error first
		const filePath = path.join(__dirname, '../fixtures/invalid-format.txt');
		await page.locator('input[type="file"]').setInputFiles(filePath);

		// Error should be visible
		await expect(page.getByRole('alert')).toBeVisible();

		// Upload a valid file
		const validPath = path.join(__dirname, '../fixtures/valid-temperature.csv');
		await page.locator('input[type="file"]').setInputFiles(validPath);

		// Error should be cleared
		await expect(page.getByRole('alert')).not.toBeVisible();
	});

	test.skip('should handle cancel during processing', async ({ page }) => {
		// Upload file
		const filePath = path.join(__dirname, '../fixtures/valid-temperature.csv');
		await uploadFileAndWaitForScan(page, filePath);

		// Enter location ID
		await page.getByLabel(/Monitoring Location ID/i).fill('Indian Bay D-IBS');

		// Start processing
		await page.getByRole('button', { name: /Calculate Average Temperature/i }).click();

		// If cancel button appears, click it
		const cancelButton = page.getByRole('button', { name: /cancel/i });

		if (await cancelButton.isVisible({ timeout: 1000 }).catch(() => false)) {
			await cancelButton.click();

			// Should show cancellation message or stop processing
			await expect(page.getByText(/cancel/i)).toBeVisible();
		}
	});

	test.skip('should validate file before processing', async ({ page }) => {
		// Upload valid file
		const filePath = path.join(__dirname, '../fixtures/valid-temperature.csv');
		await page.locator('input[type="file"]').setInputFiles(filePath);

		// Clear the file by removing it
		await page.locator('button[aria-label="Remove file"]').click();

		// Verify file is removed
		await expect(page.getByText('valid-temperature.csv')).not.toBeVisible();

		// Process button should be disabled
		await expect(page.getByRole('button', { name: /Calculate Average Temperature/i })).toBeDisabled();
	});

	test.skip('should show appropriate error for corrupted CSV', async ({ page }) => {
		// The invalid-format.txt file should trigger an error
		const filePath = path.join(__dirname, '../fixtures/invalid-format.txt');
		await page.locator('input[type="file"]').setInputFiles(filePath);

		// Should show error immediately on upload
		await expect(page.getByRole('alert')).toBeVisible();

		// Error message should mention CSV
		await expect(page.getByText(/CSV/i)).toBeVisible();
	});

	test.skip('should maintain form state after error', async ({ page }) => {
		// Upload valid file
		const filePath = path.join(__dirname, '../fixtures/valid-temperature.csv');
		await page.locator('input[type="file"]').setInputFiles(filePath);

		// Enter location ID
		const locationId = 'Indian Bay D-IBS';
		await page.getByLabel(/Monitoring Location ID/i).fill(locationId);

		// Upload invalid file to trigger error
		const invalidPath = path.join(__dirname, '../fixtures/invalid-format.txt');
		await page.locator('input[type="file"]').setInputFiles(invalidPath);

		// Location ID should still be there
		await expect(page.getByLabel(/Monitoring Location ID/i)).toHaveValue(locationId);
	});
});
