<script lang="ts">
	/**
	 * ErrorMessage Component
	 *
	 * A styled alert component for displaying errors, warnings, and info messages.
	 * Features:
	 * - Multiple severity levels (error, warning, info)
	 * - Dismissible option
	 * - Icon support
	 * - Accessibility support
	 *
	 * @component
	 * @example
	 * ```svelte
	 * <ErrorMessage
	 *   type="error"
	 *   message="Failed to process CSV file"
	 *   dismissible={true}
	 *   on:dismiss={() => clearError()}
	 * />
	 * ```
	 */

	/**
	 * Props
	 */
	interface Props {
		/** The type/severity of the message */
		type?: 'error' | 'warning' | 'info';
		/** The message to display */
		message: string;
		/** Whether the message can be dismissed */
		dismissible?: boolean;
		/** Callback when dismissed */
		ondismiss?: () => void;
	}

	let { type = 'error', message, dismissible = true, ondismiss }: Props = $props();

	/** Local state */
	let visible = $state(true);

	/** Computed styles based on type */
	let styles = $derived(
		type === 'error'
			? {
					container: 'bg-accent-50 border-accent-200 text-accent-800',
					icon: 'text-accent-600',
					iconPath:
						'M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z'
				}
			: type === 'warning'
				? {
						container: 'bg-yellow-50 border-yellow-200 text-yellow-800',
						icon: 'text-yellow-600',
						iconPath:
							'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z'
					}
				: {
						container: 'bg-primary-50 border-primary-200 text-primary-800',
						icon: 'text-primary-600',
						iconPath:
							'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z'
					}
	);

	/**
	 * Handles dismiss button click
	 */
	function handleDismiss() {
		visible = false;
		if (ondismiss) {
			ondismiss();
		}
	}
</script>

{#if visible}
	<div
		class="border rounded-lg p-4 {styles.container}"
		role="alert"
		aria-live="assertive"
	>
		<div class="flex gap-3">
			<!-- Icon -->
			<div class="flex-shrink-0">
				<svg
					class="w-5 h-5 {styles.icon}"
					fill="none"
					stroke="currentColor"
					viewBox="0 0 24 24"
					aria-hidden="true"
				>
					<path
						stroke-linecap="round"
						stroke-linejoin="round"
						stroke-width="2"
						d={styles.iconPath}
					/>
				</svg>
			</div>

			<!-- Message -->
			<div class="flex-1 text-sm">
				<p>{message}</p>
			</div>

			<!-- Dismiss button -->
			{#if dismissible}
				<button
					type="button"
					onclick={handleDismiss}
					class="flex-shrink-0 text-{type === 'error'
						? 'accent'
						: type === 'warning'
							? 'yellow'
							: 'primary'}-600 hover:text-{type === 'error'
						? 'accent'
						: type === 'warning'
							? 'yellow'
							: 'primary'}-800 transition-colors"
					aria-label="Dismiss message"
				>
					<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							stroke-width="2"
							d="M6 18L18 6M6 6l12 12"
						/>
					</svg>
				</button>
			{/if}
		</div>
	</div>
{/if}
