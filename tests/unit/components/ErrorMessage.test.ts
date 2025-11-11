/**
 * ErrorMessage Component - Unit Tests
 *
 * These tests verify the ErrorMessage component behavior including:
 * - Rendering different message types (error, warning, info)
 * - Displaying correct icons and styles for each type
 * - Dismissible functionality
 * - Accessibility attributes
 *
 * Test Coverage:
 * - Positive scenarios (all message types)
 * - User interactions (dismiss)
 * - Accessibility (ARIA attributes)
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import ErrorMessage from '$lib/components/ErrorMessage.svelte';

describe('ErrorMessage Component', () => {
	describe('Error Type', () => {
		it('should render error message with correct styling', () => {
			render(ErrorMessage, {
				props: {
					type: 'error',
					message: 'This is an error message'
				}
			});

			const alert = screen.getByRole('alert');
			expect(alert).toBeInTheDocument();
			expect(alert).toHaveTextContent('This is an error message');
			expect(alert).toHaveClass('bg-accent-50', 'border-accent-200');
		});

		it('should render error icon', () => {
			render(ErrorMessage, {
				props: {
					type: 'error',
					message: 'Error occurred'
				}
			});

			const icon = screen.getByRole('alert').querySelector('svg');
			expect(icon).toBeInTheDocument();
			expect(icon).toHaveClass('text-accent-600');
		});

		it('should have correct ARIA attributes for error', () => {
			render(ErrorMessage, {
				props: {
					type: 'error',
					message: 'Error message'
				}
			});

			const alert = screen.getByRole('alert');
			expect(alert).toHaveAttribute('aria-live', 'assertive');
		});
	});

	describe('Warning Type', () => {
		it('should render warning message with correct styling', () => {
			render(ErrorMessage, {
				props: {
					type: 'warning',
					message: 'This is a warning message'
				}
			});

			const alert = screen.getByRole('alert');
			expect(alert).toBeInTheDocument();
			expect(alert).toHaveTextContent('This is a warning message');
			expect(alert).toHaveClass('bg-yellow-50', 'border-yellow-200');
		});

		it('should render warning icon', () => {
			render(ErrorMessage, {
				props: {
					type: 'warning',
					message: 'Warning occurred'
				}
			});

			const icon = screen.getByRole('alert').querySelector('svg');
			expect(icon).toBeInTheDocument();
			expect(icon).toHaveClass('text-yellow-600');
		});

		it('should have correct ARIA attributes for warning', () => {
			render(ErrorMessage, {
				props: {
					type: 'warning',
					message: 'Warning message'
				}
			});

			const alert = screen.getByRole('alert');
			expect(alert).toHaveAttribute('aria-live', 'assertive');
		});
	});

	describe('Info Type', () => {
		it('should render info message with correct styling', () => {
			render(ErrorMessage, {
				props: {
					type: 'info',
					message: 'This is an info message'
				}
			});

			const alert = screen.getByRole('alert');
			expect(alert).toBeInTheDocument();
			expect(alert).toHaveTextContent('This is an info message');
			expect(alert).toHaveClass('bg-primary-50', 'border-primary-200');
		});

		it('should render info icon', () => {
			render(ErrorMessage, {
				props: {
					type: 'info',
					message: 'Info message'
				}
			});

			const icon = screen.getByRole('alert').querySelector('svg');
			expect(icon).toBeInTheDocument();
			expect(icon).toHaveClass('text-primary-600');
		});

		it('should have correct ARIA attributes for info', () => {
			render(ErrorMessage, {
				props: {
					type: 'info',
					message: 'Info message'
				}
			});

			const alert = screen.getByRole('alert');
			expect(alert).toHaveAttribute('aria-live', 'assertive');
		});
	});

	describe('Dismissible Functionality', () => {
		it('should render dismiss button when dismissible is true', () => {
			render(ErrorMessage, {
				props: {
					type: 'error',
					message: 'Dismissible error',
					dismissible: true
				}
			});

			const dismissButton = screen.getByRole('button', { name: /dismiss/i });
			expect(dismissButton).toBeInTheDocument();
		});

		it('should not render dismiss button when dismissible is false', () => {
			render(ErrorMessage, {
				props: {
					type: 'error',
					message: 'Non-dismissible error',
					dismissible: false
				}
			});

			const dismissButton = screen.queryByRole('button', { name: /dismiss/i });
			expect(dismissButton).not.toBeInTheDocument();
		});

		it('should call ondismiss callback when dismiss button is clicked', async () => {
			const user = userEvent.setup();
			const ondismiss = vi.fn();

			render(ErrorMessage, {
				props: {
					type: 'error',
					message: 'Dismissible error',
					dismissible: true,
					ondismiss
				}
			});

			const dismissButton = screen.getByRole('button', { name: /dismiss/i });
			await user.click(dismissButton);

			expect(ondismiss).toHaveBeenCalledTimes(1);
		});

		it('should have correct ARIA label on dismiss button', () => {
			render(ErrorMessage, {
				props: {
					type: 'error',
					message: 'Dismissible error',
					dismissible: true
				}
			});

			const dismissButton = screen.getByRole('button', { name: /dismiss/i });
			expect(dismissButton).toHaveAttribute('aria-label', 'Dismiss message');
		});
	});

	describe('Message Content', () => {
		it('should display long messages correctly', () => {
			const longMessage = 'This is a very long error message that should wrap properly and remain readable even when it spans multiple lines in the component.';

			render(ErrorMessage, {
				props: {
					type: 'error',
					message: longMessage
				}
			});

			expect(screen.getByText(longMessage)).toBeInTheDocument();
		});

		it('should display short messages correctly', () => {
			render(ErrorMessage, {
				props: {
					type: 'error',
					message: 'Error'
				}
			});

			expect(screen.getByText('Error')).toBeInTheDocument();
		});

		it('should handle special characters in messages', () => {
			const message = 'Error: File "test.csv" couldn\'t be processed (size: 500MB)';

			render(ErrorMessage, {
				props: {
					type: 'error',
					message
				}
			});

			expect(screen.getByText(message)).toBeInTheDocument();
		});
	});

	describe('Edge Cases', () => {
		it('should render with default dismissible value (true)', () => {
			render(ErrorMessage, {
				props: {
					type: 'error',
					message: 'Default dismissible'
				}
			});

			const dismissButton = screen.queryByRole('button', { name: /dismiss/i });
			expect(dismissButton).toBeInTheDocument();
		});

		it('should render empty message', () => {
			render(ErrorMessage, {
				props: {
					type: 'error',
					message: ''
				}
			});

			const alert = screen.getByRole('alert');
			expect(alert).toBeInTheDocument();
		});
	});
});
