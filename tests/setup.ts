/**
 * Vitest Test Setup
 *
 * This file is automatically loaded before all tests run.
 * It configures the testing environment with:
 * - jest-dom matchers for better assertions
 * - Automatic cleanup after each test
 */

import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/svelte';

// Automatically cleanup after each test
afterEach(() => {
	cleanup();
});
