/**
 * ProgressBar Component - Unit Tests
 *
 * These tests verify the ProgressBar component behavior including:
 * - Progress percentage display
 * - Progress bar width calculation
 * - Color transitions based on progress
 * - Cancel functionality
 * - Message display
 *
 * Test Coverage:
 * - Positive scenarios (various progress values)
 * - User interactions (cancel button)
 * - Edge cases (0%, 100%, out of bounds)
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import ProgressBar from '$lib/components/ProgressBar.svelte';

describe('ProgressBar Component', () => {
	describe('Progress Display', () => {
		it('should render progress bar at 0%', () => {
			render(ProgressBar, {
				props: {
					progress: 0,
					message: 'Starting...'
				}
			});

			expect(screen.getByText('Starting...')).toBeInTheDocument();
			expect(screen.getByText('0%')).toBeInTheDocument();
		});

		it('should render progress bar at 50%', () => {
			render(ProgressBar, {
				props: {
					progress: 50,
					message: 'Processing...'
				}
			});

			expect(screen.getByText('Processing...')).toBeInTheDocument();
			expect(screen.getByText('50%')).toBeInTheDocument();
		});

		it('should render progress bar at 100%', () => {
			render(ProgressBar, {
				props: {
					progress: 100,
					message: 'Complete!'
				}
			});

			expect(screen.getByText('Complete!')).toBeInTheDocument();
			expect(screen.getByText('100%')).toBeInTheDocument();
		});

		it('should display decimal progress values', () => {
			render(ProgressBar, {
				props: {
					progress: 33.33,
					message: 'Processing...'
				}
			});

			expect(screen.getByText('33%')).toBeInTheDocument();
		});

		it('should round progress percentage for display', () => {
			render(ProgressBar, {
				props: {
					progress: 66.7,
					message: 'Processing...'
				}
			});

			expect(screen.getByText('67%')).toBeInTheDocument();
		});
	});

	describe('Progress Bar Width', () => {
		it('should set correct width style for 0%', () => {
			const { container } = render(ProgressBar, {
				props: {
					progress: 0,
					message: 'Starting...'
				}
			});

			const progressFill = container.querySelector('[style*="width"]');
			expect(progressFill).toHaveStyle({ width: '0%' });
		});

		it('should set correct width style for 50%', () => {
			const { container } = render(ProgressBar, {
				props: {
					progress: 50,
					message: 'Processing...'
				}
			});

			const progressFill = container.querySelector('[style*="width"]');
			expect(progressFill).toHaveStyle({ width: '50%' });
		});

		it('should set correct width style for 100%', () => {
			const { container } = render(ProgressBar, {
				props: {
					progress: 100,
					message: 'Complete!'
				}
			});

			const progressFill = container.querySelector('[style*="width"]');
			expect(progressFill).toHaveStyle({ width: '100%' });
		});
	});

	describe('Progress Bar Colors', () => {
		it('should use primary color for progress < 33%', () => {
			const { container } = render(ProgressBar, {
				props: {
					progress: 20,
					message: 'Starting...'
				}
			});

			const progressFill = container.querySelector('.bg-primary-500');
			expect(progressFill).toBeInTheDocument();
		});

		it('should use accent color for 33% <= progress < 66%', () => {
			const { container } = render(ProgressBar, {
				props: {
					progress: 50,
					message: 'Processing...'
				}
			});

			const progressFill = container.querySelector('.bg-accent-500');
			expect(progressFill).toBeInTheDocument();
		});

		it('should use secondary color for progress >= 66%', () => {
			const { container } = render(ProgressBar, {
				props: {
					progress: 80,
					message: 'Almost done...'
				}
			});

			const progressFill = container.querySelector('.bg-secondary-500');
			expect(progressFill).toBeInTheDocument();
		});

		it('should use primary color at exactly 33%', () => {
			const { container } = render(ProgressBar, {
				props: {
					progress: 33,
					message: 'Processing...'
				}
			});

			const progressFill = container.querySelector('.bg-accent-500');
			expect(progressFill).toBeInTheDocument();
		});

		it('should use accent color at exactly 66%', () => {
			const { container } = render(ProgressBar, {
				props: {
					progress: 66,
					message: 'Processing...'
				}
			});

			const progressFill = container.querySelector('.bg-secondary-500');
			expect(progressFill).toBeInTheDocument();
		});
	});

	describe('Cancel Functionality', () => {
		it('should render cancel button when showCancel is true', () => {
			render(ProgressBar, {
				props: {
					progress: 50,
					message: 'Processing...',
					showCancel: true
				}
			});

			const cancelButton = screen.getByRole('button', { name: /cancel/i });
			expect(cancelButton).toBeInTheDocument();
		});

		it('should not render cancel button when showCancel is false', () => {
			render(ProgressBar, {
				props: {
					progress: 50,
					message: 'Processing...',
					showCancel: false
				}
			});

			const cancelButton = screen.queryByRole('button', { name: /cancel/i });
			expect(cancelButton).not.toBeInTheDocument();
		});

		it('should call oncancel callback when cancel button is clicked', async () => {
			const user = userEvent.setup();
			const oncancel = vi.fn();

			render(ProgressBar, {
				props: {
					progress: 50,
					message: 'Processing...',
					showCancel: true,
					oncancel
				}
			});

			const cancelButton = screen.getByRole('button', { name: /cancel/i });
			await user.click(cancelButton);

			expect(oncancel).toHaveBeenCalledTimes(1);
		});

		it('should not render cancel button by default', () => {
			render(ProgressBar, {
				props: {
					progress: 50,
					message: 'Processing...'
				}
			});

			const cancelButton = screen.queryByRole('button', { name: /cancel/i });
			expect(cancelButton).not.toBeInTheDocument();
		});
	});

	describe('Message Display', () => {
		it('should display custom message', () => {
			render(ProgressBar, {
				props: {
					progress: 50,
					message: 'Custom processing message'
				}
			});

			expect(screen.getByText('Custom processing message')).toBeInTheDocument();
		});

		it('should display empty message', () => {
			render(ProgressBar, {
				props: {
					progress: 50,
					message: ''
				}
			});

			// Should still render the component
			expect(screen.getByText('50%')).toBeInTheDocument();
		});

		it('should display long message', () => {
			const longMessage = 'Processing large CSV file with complex data structures and multiple columns...';

			render(ProgressBar, {
				props: {
					progress: 50,
					message: longMessage
				}
			});

			expect(screen.getByText(longMessage)).toBeInTheDocument();
		});
	});

	describe('Edge Cases', () => {
		it('should handle negative progress values', () => {
			const { container } = render(ProgressBar, {
				props: {
					progress: -10,
					message: 'Invalid progress'
				}
			});

			// Progress should be clamped to 0%
			expect(screen.getByText('-10%')).toBeInTheDocument();
			const progressFill = container.querySelector('[style*="width"]');
			expect(progressFill).toHaveStyle({ width: '0%' });
		});

		it('should handle progress values over 100%', () => {
			const { container } = render(ProgressBar, {
				props: {
					progress: 150,
					message: 'Over 100%'
				}
			});

			expect(screen.getByText('150%')).toBeInTheDocument();
			const progressFill = container.querySelector('[style*="width"]');
			expect(progressFill).toHaveStyle({ width: '100%' });
		});

		it('should handle zero progress', () => {
			const { container } = render(ProgressBar, {
				props: {
					progress: 0,
					message: 'Not started'
				}
			});

			expect(screen.getByText('0%')).toBeInTheDocument();
			const progressFill = container.querySelector('[style*="width"]');
			expect(progressFill).toHaveStyle({ width: '0%' });
		});

		it('should render with minimal props', () => {
			render(ProgressBar, {
				props: {
					progress: 42,
					message: 'Processing...'
				}
			});

			expect(screen.getByText('42%')).toBeInTheDocument();
			expect(screen.getByText('Processing...')).toBeInTheDocument();
		});
	});

	describe('Accessibility', () => {
		it('should have progress role', () => {
			const { container } = render(ProgressBar, {
				props: {
					progress: 50,
					message: 'Processing...'
				}
			});

			const progressBar = container.querySelector('[role="progressbar"]');
			expect(progressBar).toBeInTheDocument();
		});

		it('should have correct aria-valuenow', () => {
			const { container } = render(ProgressBar, {
				props: {
					progress: 75,
					message: 'Processing...'
				}
			});

			const progressBar = container.querySelector('[role="progressbar"]');
			expect(progressBar).toHaveAttribute('aria-valuenow', '75');
		});

		it('should have aria-valuemin and aria-valuemax', () => {
			const { container } = render(ProgressBar, {
				props: {
					progress: 50,
					message: 'Processing...'
				}
			});

			const progressBar = container.querySelector('[role="progressbar"]');
			expect(progressBar).toHaveAttribute('aria-valuemin', '0');
			expect(progressBar).toHaveAttribute('aria-valuemax', '100');
		});
	});
});
