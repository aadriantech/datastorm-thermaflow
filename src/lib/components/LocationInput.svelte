<script lang="ts">
	/**
	 * LocationInput Component
	 *
	 * An input field for entering MonitoringLocationID with auto-detection support.
	 * Features:
	 * - Auto-populated dropdown when locations are scanned from file
	 * - Manual input fallback when no locations provided
	 * - Loading state during scan
	 * - Input validation and sanitization
	 * - Clear visual feedback
	 * - Accessibility support
	 * - Keyboard submit support (Enter key)
	 *
	 * @component
	 * @example
	 * ```svelte
	 * <LocationInput
	 *   bind:value={locationId}
	 *   availableLocations={['OL', 'WL', 'CRL']}
	 *   scanning={false}
	 *   on:submit={() => handleSubmit()}
	 *   disabled={processing}
	 * />
	 * ```
	 */

	/**
	 * Props
	 */
	interface Props {
		/** The location ID value */
		value?: string;
		/** Array of available location IDs (from scan) */
		availableLocations?: string[];
		/** Whether currently scanning for locations */
		scanning?: boolean;
		/** Placeholder text */
		placeholder?: string;
		/** Whether the input is disabled */
		disabled?: boolean;
		/** Whether to show error state */
		error?: string | null;
		/** Callback when value changes */
		onchange?: () => void;
		/** Callback when Enter is pressed */
		onsubmit?: () => void;
	}

	let {
		value = $bindable(''),
		availableLocations = [],
		scanning = false,
		placeholder = 'e.g., Indian Bay D-IBS',
		disabled = false,
		error = null,
		onchange,
		onsubmit
	}: Props = $props();

	// Determine if we should show dropdown (have locations and not scanning)
	const hasLocations = $derived(availableLocations && availableLocations.length > 0);
	const showDropdown = $derived(hasLocations && !scanning);
	const showManualInput = $derived(!hasLocations && !scanning);

	/**
	 * Handles dropdown change
	 */
	function handleSelectChange(event: Event) {
		const target = event.target as HTMLSelectElement;
		value = target.value;

		// Call callback
		if (onchange) {
			onchange();
		}
	}

	/**
	 * Handles input change
	 */
	function handleInput(event: Event) {
		const target = event.target as HTMLInputElement;
		value = target.value;

		// Call callback
		if (onchange) {
			onchange();
		}
	}

	/**
	 * Handles Enter key press
	 */
	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Enter' && !disabled) {
			if (onsubmit) {
				onsubmit();
			}
		}
	}
</script>

<div class="w-full">
	<label
		for={showDropdown ? 'location-select' : 'location-input'}
		class="label"
	>
		Monitoring Location ID
		<span class="text-accent-500">*</span>
	</label>

	{#if scanning}
		<!-- Loading state -->
		<div class="input flex items-center gap-2 bg-gray-50">
			<svg
				class="animate-spin h-5 w-5 text-primary-600"
				xmlns="http://www.w3.org/2000/svg"
				fill="none"
				viewBox="0 0 24 24"
			>
				<circle
					class="opacity-25"
					cx="12"
					cy="12"
					r="10"
					stroke="currentColor"
					stroke-width="4"
				></circle>
				<path
					class="opacity-75"
					fill="currentColor"
					d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
				></path>
			</svg>
			<span class="text-sm text-data-muted">Scanning for location IDs...</span>
		</div>
	{:else if showDropdown}
		<!-- Dropdown mode (auto-detected locations) -->
		<select
			id="location-select"
			bind:value
			{disabled}
			onchange={handleSelectChange}
			class="input {error ? 'border-accent-500 focus:ring-accent-500' : ''}"
			aria-label="Monitoring Location ID"
			aria-required="true"
			aria-invalid={error ? 'true' : 'false'}
			aria-describedby={error ? 'location-error' : 'location-help'}
		>
			<option value="">Select a location...</option>
			{#each availableLocations as location}
				<option value={location}>{location}</option>
			{/each}
		</select>

		<p id="location-help" class="mt-1 text-xs text-data-muted">
			Found {availableLocations.length} location{availableLocations.length === 1 ? '' : 's'} in this
			file
		</p>
	{:else if showManualInput}
		<!-- Manual input mode (no locations detected) -->
		<input
			id="location-input"
			type="text"
			bind:value
			{placeholder}
			{disabled}
			oninput={handleInput}
			onkeydown={handleKeydown}
			class="input {error ? 'border-accent-500 focus:ring-accent-500' : ''}"
			aria-label="Monitoring Location ID"
			aria-required="true"
			aria-invalid={error ? 'true' : 'false'}
			aria-describedby={error ? 'location-error' : 'location-help'}
		/>

		<p id="location-help" class="mt-1 text-xs text-data-muted">
			Enter the location ID to filter temperature readings (e.g., "Indian Bay D-IBS")
		</p>
	{/if}

	{#if error}
		<p id="location-error" class="mt-1 text-sm text-accent-600" role="alert">
			{error}
		</p>
	{/if}
</div>
