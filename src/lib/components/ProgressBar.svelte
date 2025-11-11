<script lang="ts">
	/**
	 * ProgressBar Component
	 *
	 * A progress bar with cancel button for showing CSV processing progress.
	 * Features:
	 * - Animated progress bar
	 * - Percentage display
	 * - Status message
	 * - Cancel button
	 * - Smooth animations
	 *
	 * @component
	 * @example
	 * ```svelte
	 * <ProgressBar
	 *   progress={45}
	 *   message="Processing CSV file..."
	 *   on:cancel={() => handleCancel()}
	 * />
	 * ```
	 */

	/**
	 * Props
	 */
	interface Props {
		/** Progress percentage (0-100) */
		progress?: number;
		/** Optional status message */
		message?: string;
		/** Whether the cancel button is shown */
		showCancel?: boolean;
		/** Callback when cancel is clicked */
		oncancel?: () => void;
	}

	let { progress = 0, message = 'Processing...', showCancel = false, oncancel }: Props = $props();

	/** Computed styles */
	let progressWidth = $derived(`${Math.min(Math.max(progress, 0), 100)}%`);
	let progressColor = $derived(
		progress < 33 ? 'bg-primary-500' : progress < 66 ? 'bg-accent-500' : 'bg-secondary-500'
	);

	/**
	 * Handles cancel button click
	 */
	function handleCancel() {
		if (oncancel) {
			oncancel();
		}
	}
</script>

<div class="w-full space-y-3">
	<!-- Progress info -->
	<div class="flex items-center justify-between text-sm">
		<span class="font-medium text-data-text">{message}</span>
		<span class="text-data-muted font-mono">{Math.round(progress)}%</span>
	</div>

	<!-- Progress bar -->
	<div class="relative w-full h-3 bg-gray-200 rounded-full overflow-hidden">
		<div
			class="{progressColor} h-full transition-all duration-300 ease-out rounded-full"
			style="width: {progressWidth}"
			role="progressbar"
			aria-valuenow={Math.round(progress)}
			aria-valuemin={0}
			aria-valuemax={100}
			aria-label="Processing progress"
		>
			<!-- Animated shimmer effect -->
			<div
				class="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-20 animate-shimmer"
			></div>
		</div>
	</div>

	<!-- Cancel button -->
	{#if showCancel}
		<div class="flex justify-end">
			<button
				type="button"
				onclick={handleCancel}
				class="btn-outline text-sm py-1 px-3"
				aria-label="Cancel processing"
			>
				Cancel
			</button>
		</div>
	{/if}
</div>

<style>
	@keyframes shimmer {
		0% {
			transform: translateX(-100%);
		}
		100% {
			transform: translateX(100%);
		}
	}

	.animate-shimmer {
		animation: shimmer 2s infinite;
	}
</style>
