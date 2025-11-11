/**
 * ResultsCard Component - Unit Tests
 *
 * These tests verify the ResultsCard component behavior including:
 * - Displaying processing results
 * - Formatting numbers and metrics
 * - Handling null/undefined results
 * - Displaying processing statistics
 *
 * Test Coverage:
 * - Positive scenarios (valid results)
 * - Negative scenarios (null averages)
 * - Edge cases (zero values, large numbers)
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import ResultsCard from '$lib/components/ResultsCard.svelte';
import type { ProcessingResult } from '$lib/types';

describe('ResultsCard Component', () => {
	describe('Successful Results Display', () => {
		it('should display average temperature', () => {
			const result: ProcessingResult = {
				average: 8.3,
				count: 50,
				fileSizeBytes: 1024 * 1024, // 1MB
				processingTimeMs: 250,
				locationId: 'Test Location'
			};

			render(ResultsCard, {
				props: { result }
			});

			expect(screen.getByText('8.30')).toBeInTheDocument();
			expect(screen.getByText('°C')).toBeInTheDocument();
		});

		it('should display record counts', () => {
			const result: ProcessingResult = {
				average: 10.5,
				count: 1000,
				fileSizeBytes: 1024,
				processingTimeMs: 500,
				locationId: 'Test Location'
	};

			render(ResultsCard, {
				props: { result }
			});

			expect(screen.getByText(/1,000/)).toBeInTheDocument(); // Records with commas
			expect(screen.getByText(/records found/i)).toBeInTheDocument(); // Label
		});

		it('should display file size in human-readable format', () => {
			const result: ProcessingResult = {
				average: 7.5,
				count: 100,
				fileSizeBytes: 450 * 1024 * 1024, // 450MB
				processingTimeMs: 4500,
				locationId: 'Test Location'
	};

			render(ResultsCard, {
				props: { result }
			});

			expect(screen.getByText(/450 MB/)).toBeInTheDocument();
		});

		it('should display processing time', () => {
			const result: ProcessingResult = {
				average: 5.5,
				count: 100,
				fileSizeBytes: 1024,
				processingTimeMs: 1500, // 1.5 seconds
				locationId: 'Test Location'
	};

			render(ResultsCard, {
				props: { result }
			});

			expect(screen.getByText(/1.5s/)).toBeInTheDocument();
		});

		it('should display all four metrics', () => {
			const result: ProcessingResult = {
				average: 12.75,
				count: 500,
				fileSizeBytes: 2048,
				processingTimeMs: 300,
				locationId: 'Test Location'
	};

			render(ResultsCard, {
				props: { result }
			});

			// Check all metrics are present
			expect(screen.getByText(/average temperature/i)).toBeInTheDocument();
			expect(screen.getByText(/records found/i)).toBeInTheDocument();
			expect(screen.getByText(/file size/i)).toBeInTheDocument();
			expect(screen.getByText(/processing time/i)).toBeInTheDocument();
		});

		it('should format large record counts with commas', () => {
			const result: ProcessingResult = {
				average: 8.0,
				count: 1234567,
				fileSizeBytes: 1024,
				processingTimeMs: 100,
				locationId: 'Test Location'
	};

			render(ResultsCard, {
				props: { result }
			});

			expect(screen.getByText(/1,234,567/)).toBeInTheDocument();
		});
	});

	describe('Null Average Handling', () => {
		it('should display N/A when average is null', () => {
			const result: ProcessingResult = {
				average: null,
				count: 100,
				fileSizeBytes: 1024,
				processingTimeMs: 250,
				locationId: 'Test Location'
	};

			render(ResultsCard, {
				props: { result }
			});

			expect(screen.getByText(/no data found/i)).toBeInTheDocument();
		});

		it('should show helpful message when no matches found', () => {
			const result: ProcessingResult = {
				average: null,
				count: 0,
				fileSizeBytes: 1024,
				processingTimeMs: 250,
				locationId: 'Test Location'
	};

			render(ResultsCard, {
				props: { result }
			});

			expect(screen.getByText(/no matching records found/i)).toBeInTheDocument();
		});

		it('should still display other metrics when average is null', () => {
			const result: ProcessingResult = {
				average: null,
				count: 100,
				fileSizeBytes: 1024 * 1024,
				processingTimeMs: 500,
				locationId: 'Test Location'
	};

			render(ResultsCard, {
				props: { result }
			});

			expect(screen.getByText(/1 MB/)).toBeInTheDocument();
			expect(screen.getByText(/500ms/)).toBeInTheDocument();
			expect(screen.getByText(/100/)).toBeInTheDocument(); // Record count
		});
	});

	describe('Decimal Precision', () => {
		it('should format temperature to 2 decimal places', () => {
			const result: ProcessingResult = {
				average: 8.333333,
				count: 100,
				fileSizeBytes: 1024,
				processingTimeMs: 100,
				locationId: 'Test Location'
	};

			render(ResultsCard, {
				props: { result }
			});

			expect(screen.getByText('8.33')).toBeInTheDocument();
		});

		it('should display integer averages with decimals', () => {
			const result: ProcessingResult = {
				average: 10,
				count: 100,
				fileSizeBytes: 1024,
				processingTimeMs: 100,
				locationId: 'Test Location'
	};

			render(ResultsCard, {
				props: { result }
			});

			expect(screen.getByText('10.00')).toBeInTheDocument();
		});

		it('should handle negative temperatures', () => {
			const result: ProcessingResult = {
				average: -5.25,
				count: 100,
				fileSizeBytes: 1024,
				processingTimeMs: 100,
				locationId: 'Test Location'
	};

			render(ResultsCard, {
				props: { result }
			});

			expect(screen.getByText('-5.25')).toBeInTheDocument();
		});

		it('should handle zero temperature', () => {
			const result: ProcessingResult = {
				average: 0,
				count: 100,
				fileSizeBytes: 1024,
				processingTimeMs: 100,
				locationId: 'Test Location'
	};

			render(ResultsCard, {
				props: { result }
			});

			expect(screen.getByText('0.00')).toBeInTheDocument();
		});
	});

	describe('File Size Formatting', () => {
		it('should format bytes', () => {
			const result: ProcessingResult = {
				average: 8.5,
				count: 10,
				fileSizeBytes: 500,
				processingTimeMs: 50,
				locationId: 'Test Location'
	};

			render(ResultsCard, {
				props: { result }
			});

			expect(screen.getByText(/500 Bytes/)).toBeInTheDocument();
		});

		it('should format kilobytes', () => {
			const result: ProcessingResult = {
				average: 8.5,
				count: 100,
				fileSizeBytes: 653 * 1024, // 653KB
				processingTimeMs: 100,
				locationId: 'Test Location'
	};

			render(ResultsCard, {
				props: { result }
			});

			expect(screen.getByText(/653 KB/)).toBeInTheDocument();
		});

		it('should format megabytes', () => {
			const result: ProcessingResult = {
				average: 8.5,
				count: 100,
				fileSizeBytes: 100 * 1024 * 1024, // 100MB
				processingTimeMs: 2000,
				locationId: 'Test Location'
	};

			render(ResultsCard, {
				props: { result }
			});

			expect(screen.getByText(/100 MB/)).toBeInTheDocument();
		});
	});

	describe('Processing Time Formatting', () => {
		it('should format milliseconds', () => {
			const result: ProcessingResult = {
				average: 8.5,
				count: 100,
				fileSizeBytes: 1024,
				processingTimeMs: 250,
				locationId: 'Test Location'
	};

			render(ResultsCard, {
				props: { result }
			});

			expect(screen.getByText(/250ms/)).toBeInTheDocument();
		});

		it('should format seconds', () => {
			const result: ProcessingResult = {
				average: 8.5,
				count: 100,
				fileSizeBytes: 1024,
				processingTimeMs: 3000,
				locationId: 'Test Location'
	};

			render(ResultsCard, {
				props: { result }
			});

			expect(screen.getByText(/3.0s/)).toBeInTheDocument();
		});

		it('should format minutes', () => {
			const result: ProcessingResult = {
				average: 8.5,
				count: 100,
				fileSizeBytes: 1024,
				processingTimeMs: 120000, // 2 minutes
				locationId: 'Test Location'
	};

			render(ResultsCard, {
				props: { result }
			});

			expect(screen.getByText(/2.0min/)).toBeInTheDocument();
		});

		it('should handle very fast processing', () => {
			const result: ProcessingResult = {
				average: 8.5,
				count: 10,
				fileSizeBytes: 100,
				processingTimeMs: 5,
				locationId: 'Test Location'
	};

			render(ResultsCard, {
				props: { result }
			});

			expect(screen.getByText(/5ms/)).toBeInTheDocument();
		});
	});

	describe('Edge Cases', () => {
		it('should handle zero matched records', () => {
			const result: ProcessingResult = {
				average: null,
				count: 0,
				fileSizeBytes: 1024,
				processingTimeMs: 100,
				locationId: 'Test Location'
	};

			render(ResultsCard, {
				props: { result }
			});

			expect(screen.getByText('0')).toBeInTheDocument();
			expect(screen.getByText(/no matching records found/i)).toBeInTheDocument();
		});

		it('should handle all records matching', () => {
			const result: ProcessingResult = {
				average: 9.5,
				count: 100,
				fileSizeBytes: 1024,
				processingTimeMs: 250,
				locationId: 'Test Location'
	};

			render(ResultsCard, {
				props: { result }
			});

			expect(screen.getByText('100')).toBeInTheDocument();
			expect(screen.getByText('9.50')).toBeInTheDocument();
		});

		it('should handle very small averages', () => {
			const result: ProcessingResult = {
				average: 0.01,
				count: 100,
				fileSizeBytes: 1024,
				processingTimeMs: 100,
				locationId: 'Test Location'
	};

			render(ResultsCard, {
				props: { result }
			});

			expect(screen.getByText('0.01')).toBeInTheDocument();
		});

		it('should handle very large averages', () => {
			const result: ProcessingResult = {
				average: 99.99,
				count: 100,
				fileSizeBytes: 1024,
				processingTimeMs: 100,
				locationId: 'Test Location'
	};

			render(ResultsCard, {
				props: { result }
			});

			expect(screen.getByText('99.99')).toBeInTheDocument();
		});

		it('should handle zero processing time', () => {
			const result: ProcessingResult = {
				average: 8.5,
				count: 10,
				fileSizeBytes: 100,
				processingTimeMs: 0,
				locationId: 'Test Location'
	};

			render(ResultsCard, {
				props: { result }
			});

			expect(screen.getByText(/0ms/)).toBeInTheDocument();
		});
	});

	describe('Visual Layout', () => {
		it('should display results in a card layout', () => {
			const result: ProcessingResult = {
				average: 8.5,
				count: 100,
				fileSizeBytes: 1024,
				processingTimeMs: 100,
				locationId: 'Test Location'
	};

			const { container } = render(ResultsCard, {
				props: { result }
			});

			const card = container.querySelector('.card');
			expect(card).toBeInTheDocument();
		});

		it('should have a title', () => {
			const result: ProcessingResult = {
				average: 8.5,
				count: 100,
				fileSizeBytes: 1024,
				processingTimeMs: 100,
				locationId: 'Test Location'
	};

			render(ResultsCard, {
				props: { result }
			});

			expect(screen.getByText(/processing results/i)).toBeInTheDocument();
		});

		it('should organize metrics in a grid', () => {
			const result: ProcessingResult = {
				average: 8.5,
				count: 100,
				fileSizeBytes: 1024,
				processingTimeMs: 100,
				locationId: 'Test Location'
	};

			const { container } = render(ResultsCard, {
				props: { result }
			});

			const grid = container.querySelector('.grid');
			expect(grid).toBeInTheDocument();
		});
	});

	describe('Accessibility', () => {
		it('should use semantic HTML for metrics', () => {
			const result: ProcessingResult = {
				average: 8.5,
				count: 100,
				fileSizeBytes: 1024,
				processingTimeMs: 100,
				locationId: 'Test Location'
	};

			const { container } = render(ResultsCard, {
				props: { result }
			});

			const headings = container.querySelectorAll('h2');
			expect(headings.length).toBeGreaterThan(0);
		});

		it('should have descriptive labels for metrics', () => {
			const result: ProcessingResult = {
				average: 8.5,
				count: 100,
				fileSizeBytes: 1024,
				processingTimeMs: 100,
				locationId: 'Test Location'
	};

			render(ResultsCard, {
				props: { result }
			});

			expect(screen.getByText(/average temperature/i)).toBeInTheDocument();
			expect(screen.getByText(/records found/i)).toBeInTheDocument();
			expect(screen.getByText(/file size/i)).toBeInTheDocument();
			expect(screen.getByText(/processing time/i)).toBeInTheDocument();
		});
	});
});
