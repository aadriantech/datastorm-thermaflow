<script lang="ts">
	/**
	 * FileUpload Component
	 *
	 * A drag-and-drop file upload component for CSV files.
	 * Features:
	 * - Drag and drop support
	 * - Click to browse
	 * - File size display
	 * - Visual feedback for drag states
	 * - Accessibility support
	 *
	 * @component
	 * @example
	 * ```svelte
	 * <FileUpload
	 *   on:upload={(e) => handleUpload(e.detail.file)}
	 *   disabled={processing}
	 * />
	 * ```
	 */

	import { formatFileSize } from '$lib/utils';

	/**
	 * Props
	 */
	interface Props {
		/** Whether the upload is disabled (e.g., during processing) */
		disabled?: boolean;
		/** The currently selected file (optional, for display) */
		file?: File | null;
		/** Callback when file is uploaded */
		onupload?: (_event: { detail: { file: File } }) => void;
	}

	let { disabled = false, file = $bindable(null), onupload }: Props = $props();

	/** Local state */
	let isDragging = $state(false);
	let dragCounter = $state(0);
	let fileInput: HTMLInputElement;

	/**
	 * Cleanup effect - reset drag state when disabled
	 */
	$effect(() => {
		if (disabled) {
			dragCounter = 0;
			isDragging = false;
		}
	});

	/**
	 * Attach DOM event listener for file input change
	 * Required for Playwright E2E tests which trigger native DOM events
	 */
	$effect(() => {
		if (fileInput) {
			fileInput.addEventListener('change', handleFileSelect);
			return () => {
				fileInput.removeEventListener('change', handleFileSelect);
			};
		}
	});

	/**
	 * Handles file selection from input
	 */
	function handleFileSelect(event: Event) {
		const target = event.target as HTMLInputElement;
		const files = target.files;

		if (files && files.length > 0) {
			const selectedFile = files[0];
			file = selectedFile;
			// Call callback with file
			if (onupload) {
				onupload({ detail: { file: selectedFile } });
			}
		}
	}

	/**
	 * Handles drag enter event
	 */
	function handleDragEnter(event: DragEvent) {
		event.preventDefault();
		event.stopPropagation();
		if (!disabled) {
			dragCounter++;
			isDragging = true;
		}
	}

	/**
	 * Handles drag over event
	 */
	function handleDragOver(event: DragEvent) {
		event.preventDefault();
		event.stopPropagation();
	}

	/**
	 * Handles drag leave event
	 */
	function handleDragLeave(event: DragEvent) {
		event.preventDefault();
		event.stopPropagation();
		if (!disabled) {
			dragCounter--;
			if (dragCounter === 0) {
				isDragging = false;
			}
		}
	}

	/**
	 * Handles file drop
	 */
	function handleDrop(event: DragEvent) {
		event.preventDefault();
		event.stopPropagation();
		dragCounter = 0;
		isDragging = false;

		if (disabled) return;

		const files = event.dataTransfer?.files;
		if (files && files.length > 0) {
			const droppedFile = files[0];
			file = droppedFile;
			// Call callback with file
			if (onupload) {
				onupload({ detail: { file: droppedFile } });
			}
		}
	}

	/**
	 * Opens file browser
	 */
	function openFileBrowser() {
		if (!disabled) {
			fileInput?.click();
		}
	}
</script>

<div class="w-full">
	<!-- Hidden file input -->
	<input
		bind:this={fileInput}
		type="file"
		accept=".csv,text/csv,application/csv"
		{disabled}
		class="hidden"
		aria-label="CSV file input"
	/>

	<!-- Drag and drop area -->
	<div
		role="button"
		tabindex={disabled ? -1 : 0}
		onclick={openFileBrowser}
		onkeydown={(e) => e.key === 'Enter' && openFileBrowser()}
		ondragenter={handleDragEnter}
		ondragover={handleDragOver}
		ondragleave={handleDragLeave}
		ondrop={handleDrop}
		class="relative border-2 border-dashed rounded-lg p-8 text-center transition-all duration-200 cursor-pointer {isDragging
			? 'border-primary-500 bg-primary-50'
			: 'border-data-border hover:border-primary-400 bg-white'} {disabled
			? 'opacity-50 cursor-not-allowed'
			: ''}"
		aria-label="Drag and drop CSV file or click to browse"
	>
		<!-- Icon -->
		<div class="flex justify-center mb-4">
			<svg
				class="w-12 h-12 {isDragging ? 'text-primary-500' : 'text-data-muted'}"
				fill="none"
				stroke="currentColor"
				viewBox="0 0 24 24"
				aria-hidden="true"
			>
				<path
					stroke-linecap="round"
					stroke-linejoin="round"
					stroke-width="2"
					d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
				/>
			</svg>
		</div>

		<!-- Text -->
		<div class="space-y-2">
			{#if file}
				<p class="text-sm font-medium text-data-text">
					{file.name}
				</p>
				<p class="text-xs text-data-muted">
					{formatFileSize(file.size)}
				</p>
				<p class="text-xs text-primary-600">Click or drag to replace</p>
			{:else}
				<p class="text-sm font-medium text-data-text">Drop CSV file here</p>
				<p class="text-xs text-data-muted">or click to browse</p>
			{/if}
		</div>

		<!-- Drag overlay -->
		{#if isDragging}
			<div
				class="absolute inset-0 bg-primary-100 bg-opacity-50 rounded-lg flex items-center justify-center pointer-events-none"
			>
				<p class="text-primary-700 font-medium">Drop file here</p>
			</div>
		{/if}
	</div>

	<!-- Help text -->
	<p class="mt-2 text-xs text-data-muted">
		Accepts DataStream CSV files. Maximum size: 500MB
	</p>
</div>
