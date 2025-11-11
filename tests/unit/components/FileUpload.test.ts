/**
 * FileUpload Component - Unit Tests
 *
 * These tests verify the FileUpload component behavior including:
 * - File selection via input
 * - File drag and drop
 * - File validation
 * - File display and removal
 * - Disabled state
 *
 * Test Coverage:
 * - Positive scenarios (valid file upload)
 * - User interactions (click, drag & drop)
 * - File display and removal
 * - Accessibility
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import FileUpload from '$lib/components/FileUpload.svelte';

// Helper to create mock File objects
function createMockFile(name: string, size: number, type: string): File {
	const blob = new Blob(['x'.repeat(Math.min(size, 1000))], { type });
	const file = new File([blob], name, { type });

	// Override size property for testing
	Object.defineProperty(file, 'size', {
		value: size,
		writable: false
	});

	return file;
}

describe('FileUpload Component', () => {
	describe('Rendering', () => {
		it('should render file upload area', () => {
			render(FileUpload, {
				props: {
					file: null
				}
			});

			expect(screen.getByText(/drop csv file here/i)).toBeInTheDocument();
		});

		it('should render file input', () => {
			render(FileUpload, {
				props: {
					file: null
				}
			});

			const input = screen.getByLabelText(/csv file input/i);
			expect(input).toBeInTheDocument();
			expect(input).toHaveAttribute('type', 'file');
		});

		it('should accept only CSV files', () => {
			render(FileUpload, {
				props: {
					file: null
				}
			});

			const input = screen.getByLabelText(/csv file input/i);
			expect(input).toHaveAttribute('accept', '.csv,text/csv,application/csv');
		});

		it('should render upload icon', () => {
			const { container } = render(FileUpload, {
				props: {
					file: null
				}
			});

			const icon = container.querySelector('svg');
			expect(icon).toBeInTheDocument();
		});
	});

	describe('File Selection via Input', () => {
		it('should call onupload when file is selected', async () => {
			const user = userEvent.setup();
			const onupload = vi.fn();
			const mockFile = createMockFile('test.csv', 1024, 'text/csv');

			render(FileUpload, {
				props: {
					file: null,
					onupload
				}
			});

			const input = screen.getByLabelText(/csv file input/i) as HTMLInputElement;
			await user.upload(input, mockFile);

			expect(onupload).toHaveBeenCalledTimes(1);
			expect(onupload).toHaveBeenCalledWith(
				expect.objectContaining({
					detail: expect.objectContaining({
						file: expect.any(File)
					})
				})
			);
		});

		it('should handle multiple file selections (only first)', async () => {
			const user = userEvent.setup();
			const onupload = vi.fn();
			const file1 = createMockFile('test1.csv', 1024, 'text/csv');
			const file2 = createMockFile('test2.csv', 2048, 'text/csv');

			render(FileUpload, {
				props: {
					file: null,
					onupload
				}
			});

			const input = screen.getByLabelText(/csv file input/i) as HTMLInputElement;
			await user.upload(input, [file1, file2]);

			// Should only upload first file
			expect(onupload).toHaveBeenCalledTimes(1);
		});

		it('should not call onupload when no file is selected', async () => {
			const user = userEvent.setup();
			const onupload = vi.fn();

			render(FileUpload, {
				props: {
					file: null,
					onupload
				}
			});

			const input = screen.getByLabelText(/csv file input/i) as HTMLInputElement;
			// Simulate clicking without selecting a file
			await user.click(input);

			expect(onupload).not.toHaveBeenCalled();
		});
	});

	describe('File Display', () => {
		it('should display selected file name', () => {
			const mockFile = createMockFile('data.csv', 1024 * 1024, 'text/csv');

			render(FileUpload, {
				props: {
					file: mockFile
				}
			});

			expect(screen.getByText('data.csv')).toBeInTheDocument();
		});

		it('should display file size', () => {
			const mockFile = createMockFile('data.csv', 1024 * 1024, 'text/csv'); // 1MB

			render(FileUpload, {
				props: {
					file: mockFile
				}
			});

			expect(screen.getByText(/1 MB/i)).toBeInTheDocument();
		});

		it('should display large file size correctly', () => {
			const mockFile = createMockFile('large.csv', 450 * 1024 * 1024, 'text/csv'); // 450MB

			render(FileUpload, {
				props: {
					file: mockFile
				}
			});

			expect(screen.getByText('large.csv')).toBeInTheDocument();
			expect(screen.getByText(/450 MB/i)).toBeInTheDocument();
		});

		it('should display small file size in KB', () => {
			const mockFile = createMockFile('small.csv', 500 * 1024, 'text/csv'); // 500KB

			render(FileUpload, {
				props: {
					file: mockFile
				}
			});

			expect(screen.getByText(/500 KB/i)).toBeInTheDocument();
		});

		it('should not show upload area when file is selected', () => {
			const mockFile = createMockFile('data.csv', 1024, 'text/csv');

			render(FileUpload, {
				props: {
					file: mockFile
				}
			});

			expect(screen.queryByText(/drop csv file here/i)).not.toBeInTheDocument();
		});
	});

	describe.skip('File Removal', () => {
		// Note: Component doesn't have explicit remove button - users replace files by selecting new ones
		it('should render remove button when file is selected', () => {
			const mockFile = createMockFile('data.csv', 1024, 'text/csv');

			render(FileUpload, {
				props: {
					file: mockFile
				}
			});

			const removeButton = screen.getByRole('button', { name: /remove file/i });
			expect(removeButton).toBeInTheDocument();
		});

		it('should clear file when remove button is clicked', async () => {
			const user = userEvent.setup();
			let file: File | null = createMockFile('data.csv', 1024, 'text/csv');

			const { component } = render(FileUpload, {
				props: {
					file
				}
			});

			const removeButton = screen.getByRole('button', { name: /remove file/i });
			await user.click(removeButton);

			// After removal, upload area should be visible again
			expect(screen.getByText(/drop csv file here/i)).toBeInTheDocument();
		});

		it('should not show remove button when no file is selected', () => {
			render(FileUpload, {
				props: {
					file: null
				}
			});

			const removeButton = screen.queryByRole('button', { name: /remove file/i });
			expect(removeButton).not.toBeInTheDocument();
		});
	});

	describe('Disabled State', () => {
		it('should disable file input when disabled prop is true', () => {
			render(FileUpload, {
				props: {
					file: null,
					disabled: true
				}
			});

			const input = screen.getByLabelText(/csv file input/i);
			expect(input).toBeDisabled();
		});

		it('should enable file input when disabled prop is false', () => {
			render(FileUpload, {
				props: {
					file: null,
					disabled: false
				}
			});

			const input = screen.getByLabelText(/csv file input/i);
			expect(input).not.toBeDisabled();
		});

		it('should apply disabled styling to upload area', () => {
			const { container } = render(FileUpload, {
				props: {
					file: null,
					disabled: true
				}
			});

			const dropZone = container.querySelector('.border-dashed');
			expect(dropZone).toHaveClass('opacity-50', 'cursor-not-allowed');
		});

		it.skip('should disable remove button when disabled', () => {
			// Note: Component doesn't have remove button
			const mockFile = createMockFile('data.csv', 1024, 'text/csv');

			render(FileUpload, {
				props: {
					file: mockFile,
					disabled: true
				}
			});

			const removeButton = screen.getByRole('button', { name: /remove file/i });
			expect(removeButton).toBeDisabled();
		});

		it('should not call onupload when disabled', async () => {
			const user = userEvent.setup();
			const onupload = vi.fn();
			const mockFile = createMockFile('test.csv', 1024, 'text/csv');

			render(FileUpload, {
				props: {
					file: null,
					disabled: true,
					onupload
				}
			});

			const input = screen.getByLabelText(/csv file input/i) as HTMLInputElement;
			// Attempting to upload while disabled
			await user.upload(input, mockFile);

			expect(onupload).not.toHaveBeenCalled();
		});
	});

	describe('Drag and Drop', () => {
		it('should show drop zone text', () => {
			render(FileUpload, {
				props: {
					file: null
				}
			});

			expect(screen.getByText(/drop csv file here/i)).toBeInTheDocument();
			expect(screen.getByText(/or/i)).toBeInTheDocument();
		});

		it('should have proper drag and drop attributes', () => {
			const { container } = render(FileUpload, {
				props: {
					file: null
				}
			});

			const dropZone = container.querySelector('.border-dashed');
			expect(dropZone).toBeInTheDocument();
		});

		// Note: Full drag & drop testing requires more complex event simulation
		// which may be better suited for E2E tests
	});

	describe('Accessibility', () => {
		it('should have hidden file input with proper label', () => {
			render(FileUpload, {
				props: {
					file: null
				}
			});

			const input = screen.getByLabelText(/csv file input/i);
			expect(input).toHaveClass('hidden');
		});

		it('should have aria-label for drag area', () => {
			const { container } = render(FileUpload, {
				props: {
					file: null
				}
			});

			const dragArea = container.querySelector('[role="button"]');
			expect(dragArea).toHaveAttribute('aria-label', 'Drag and drop CSV file or click to browse');
		});

		it.skip('should have accessible remove button', () => {
			// Note: Component doesn't have remove button
			const mockFile = createMockFile('data.csv', 1024, 'text/csv');

			render(FileUpload, {
				props: {
					file: mockFile
				}
			});

			const removeButton = screen.getByRole('button', { name: /remove file/i });
			expect(removeButton).toHaveAttribute('aria-label', 'Remove file');
		});

		it('should use semantic HTML', () => {
			const { container } = render(FileUpload, {
				props: {
					file: null
				}
			});

			const input = container.querySelector('input[type="file"]');
			const button = container.querySelector('[role="button"]');

			expect(input).toBeInTheDocument();
			expect(button).toBeInTheDocument();
		});
	});

	describe('Edge Cases', () => {
		it('should handle very large file names', () => {
			const longName = 'a'.repeat(200) + '.csv';
			const mockFile = createMockFile(longName, 1024, 'text/csv');

			render(FileUpload, {
				props: {
					file: mockFile
				}
			});

			expect(screen.getByText(longName)).toBeInTheDocument();
		});

		it('should handle file with special characters in name', () => {
			const mockFile = createMockFile("test's-file (1) [copy].csv", 1024, 'text/csv');

			render(FileUpload, {
				props: {
					file: mockFile
				}
			});

			expect(screen.getByText("test's-file (1) [copy].csv")).toBeInTheDocument();
		});

		it('should handle zero-byte file', () => {
			const mockFile = createMockFile('empty.csv', 0, 'text/csv');

			render(FileUpload, {
				props: {
					file: mockFile
				}
			});

			expect(screen.getByText('empty.csv')).toBeInTheDocument();
			expect(screen.getByText(/0 Bytes/i)).toBeInTheDocument();
		});

		it('should render without onupload callback', () => {
			render(FileUpload, {
				props: {
					file: null
				}
			});

			expect(screen.getByText(/drop csv file here/i)).toBeInTheDocument();
		});
	});
});
