<script lang="ts">
	/**
	 * ResultsCard Component
	 *
	 * A dashboard-style card for displaying CSV processing results.
	 * Features:
	 * - Average temperature display
	 * - Record count
	 * - File size
	 * - Processing time
	 * - Data-focused design
	 *
	 * @component
	 * @example
	 * ```svelte
	 * <ResultsCard
	 *   average={8.3}
	 *   count={145}
	 *   fileSizeBytes={471859200}
	 *   processingTimeMs={3245}
	 *   locationId="Indian Bay D-IBS"
	 * />
	 * ```
	 */

	import { formatNumber, formatFileSize, formatProcessingTime } from '$lib/utils';
	import type { ProcessingResult } from '$lib/types';

	/**
	 * Props
	 */
	interface Props {
		/** The processing result to display */
		result: ProcessingResult | null;
	}

	let { result }: Props = $props();
</script>

{#if result}
	<div class="card">
		<!-- Header -->
		<div class="mb-6">
			<h2 class="text-2xl font-bold text-data-text mb-2">Processing Results</h2>
			<p class="text-sm text-data-muted">
				Location: <span class="font-mono font-medium text-data-text">{result.locationId}</span>
			</p>
		</div>

		<!-- Stats Grid -->
		<div class="grid grid-cols-1 md:grid-cols-2 gap-6">
			<!-- Average Temperature - Primary metric -->
			<div
				class="col-span-1 md:col-span-2 bg-primary-50 border-2 border-primary-200 rounded-lg p-6"
			>
				<div class="flex items-baseline gap-2">
					<span class="text-sm font-medium text-primary-700 uppercase tracking-wide">
						Average Temperature
					</span>
				</div>
				<div class="mt-2 flex items-baseline gap-2">
					{#if result.average !== null}
						<span class="text-5xl font-bold text-primary-900">
							{formatNumber(result.average)}
						</span>
						<span class="text-2xl text-primary-600">°C</span>
					{:else}
						<span class="text-2xl font-medium text-data-muted">No data found</span>
					{/if}
				</div>
			</div>

			<!-- Record Count -->
			<div class="bg-gray-50 border border-data-border rounded-lg p-4">
				<div class="flex items-center gap-2 mb-2">
					<svg
						class="w-5 h-5 text-secondary-600"
						fill="none"
						stroke="currentColor"
						viewBox="0 0 24 24"
					>
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							stroke-width="2"
							d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
						/>
					</svg>
					<span class="text-sm font-medium text-data-muted uppercase tracking-wide">
						Records Found
					</span>
				</div>
				<div class="text-3xl font-bold text-data-text">
					{result.count.toLocaleString()}
				</div>
			</div>

			<!-- Processing Time -->
			<div class="bg-gray-50 border border-data-border rounded-lg p-4">
				<div class="flex items-center gap-2 mb-2">
					<svg
						class="w-5 h-5 text-primary-600"
						fill="none"
						stroke="currentColor"
						viewBox="0 0 24 24"
					>
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							stroke-width="2"
							d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
						/>
					</svg>
					<span class="text-sm font-medium text-data-muted uppercase tracking-wide">
						Processing Time
					</span>
				</div>
				<div class="text-3xl font-bold text-data-text">
					{formatProcessingTime(result.processingTimeMs)}
				</div>
			</div>

			<!-- File Size -->
			<div class="col-span-1 md:col-span-2 bg-gray-50 border border-data-border rounded-lg p-4">
				<div class="flex items-center gap-2 mb-2">
					<svg
						class="w-5 h-5 text-data-muted"
						fill="none"
						stroke="currentColor"
						viewBox="0 0 24 24"
					>
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							stroke-width="2"
							d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
						/>
					</svg>
					<span class="text-sm font-medium text-data-muted uppercase tracking-wide">File Size</span>
				</div>
				<div class="text-2xl font-bold text-data-text">
					{formatFileSize(result.fileSizeBytes)}
				</div>
			</div>
		</div>

		<!-- Footer note -->
		{#if result.count === 0}
			<div class="mt-6 p-4 bg-accent-50 border border-accent-200 rounded-lg">
				<p class="text-sm text-accent-800">
					<strong>No matching records found.</strong> Please verify:
				</p>
				<ul class="mt-2 text-sm text-accent-700 list-disc list-inside space-y-1">
					<li>The Monitoring Location ID is correct</li>
					<li>The CSV file contains temperature data for this location</li>
					<li>The CharacteristicName column includes "Temperature, water"</li>
				</ul>
			</div>
		{/if}
	</div>
{/if}
