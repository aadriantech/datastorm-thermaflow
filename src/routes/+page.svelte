<script lang="ts">
	/**
	 * DataStream CSV Processor - Main Page
	 *
	 * This is the main application page that brings together all components
	 * to create a complete CSV processing experience.
	 *
	 * Features:
	 * - Client-side CSV processing with Web Workers
	 * - Real-time progress updates
	 * - File validation
	 * - Results display in dashboard style
	 * - Error handling
	 *
	 * Assignment: DataStream Technical Assessment
	 * Requirement: Calculate average water temperature from CSV files
	 * Performance Target: Process 450MB file in <5 seconds
	 */

	import { FileUpload, LocationInput, ProgressBar, ResultsCard, ErrorMessage } from '$lib/components';
	import {
		validateFile,
		validateLocationId,
		createCSVProcessorManager
	} from '$lib/utils';
	import type { ProcessingResult, FileValidation } from '$lib/types';

	/**
	 * Application State
	 */
	let file = $state<File | null>(null);
	let locationId = $state<string>('');
	let processing = $state(false);
	let scanning = $state(false);
	let progress = $state(0);
	let progressMessage = $state('');
	let result = $state<ProcessingResult | null>(null);
	let error = $state<string | null>(null);
	let locationError = $state<string | null>(null);
	let warnings = $state<string[]>([]);
	let availableLocations = $state<string[]>([]);
	let allResults = $state<Array<{
		locationId: string;
		average: number | null;
		count: number;
		processingTime: number;
	}>>([]);
	let processingAll = $state(false);

	/**
	 * Worker manager instance
	 */
	let workerManager = createCSVProcessorManager();

	/**
	 * Handles file upload and triggers location scan
	 */
	async function handleFileUpload(event: { detail: { file: File } }) {
		const uploadedFile = event.detail.file;

		// Validate file
		const validation: FileValidation = validateFile(uploadedFile);

		if (!validation.valid) {
			error = validation.errors[0].message;
			file = null;
			return;
		}

		// Set file and warnings
		file = uploadedFile;
		warnings = validation.warnings;
		error = null;
		result = null; // Clear previous results
		allResults = []; // Clear previous batch results
		locationId = ''; // Reset location selection
		availableLocations = []; // Clear previous locations

		// Auto-scan for location IDs
		await scanFileForLocations(uploadedFile);
	}

	/**
	 * Scans the uploaded file for unique location IDs
	 */
	async function scanFileForLocations(fileToScan: File) {
		scanning = true;
		error = null;

		try {
			const scanResult = await workerManager.scanLocationIds(
				fileToScan,
				(progressPercent) => {
					progress = progressPercent;
					progressMessage = `Scanning for locations... ${Math.round(progressPercent)}%`;
				}
			);

			// Scan complete
			availableLocations = scanResult.locationIds;
			scanning = false;
			progress = 0;
			progressMessage = '';

			// Show info message if no locations found
			if (scanResult.count === 0) {
				warnings = [...warnings, 'No location IDs found in this file. You can enter one manually.'];
			}
		} catch (err) {
			scanning = false;
			progress = 0;
			progressMessage = '';
			if (err instanceof Error) {
				// Non-critical error - allow manual entry
				warnings = [...warnings, `Could not auto-detect locations: ${err.message}. You can enter one manually.`];
			}
		}
	}

	/**
	 * Handles location ID change
	 */
	function handleLocationChange() {
		// Clear location error when user types
		locationError = null;
	}

	/**
	 * Handles form submission and starts processing
	 */
	async function handleProcess() {
		// Reset state
		error = null;
		locationError = null;
		result = null;
		progress = 0;

		// Validate inputs
		if (!file) {
			error = 'Please upload a CSV file.';
			return;
		}

		const locError = validateLocationId(locationId);
		if (locError) {
			locationError = locError.message;
			return;
		}

		// Start processing
		processing = true;

		try {
			const processingResult = await workerManager.process(
				file,
				locationId,
				(progressPercent, _bytesProcessed, _totalBytes) => {
					progress = progressPercent;
					progressMessage = `Processing... ${Math.round(progressPercent)}%`;
				}
			);

			// Processing complete
			result = processingResult;
			processing = false;
			progress = 100;
		} catch (err) {
			processing = false;
			progress = 0;
			if (err instanceof Error) {
				error = err.message;
			} else {
				error = 'An unknown error occurred during processing.';
			}
		}
	}

	/**
	 * Processes all available locations
	 */
	async function handleProcessAll() {
		// Reset state
		error = null;
		locationError = null;
		result = null;
		allResults = [];
		progress = 0;

		// Validate inputs
		if (!file) {
			error = 'Please upload a CSV file.';
			return;
		}

		if (availableLocations.length === 0) {
			error = 'No locations found. Please scan the file first.';
			return;
		}

		// Start processing
		processingAll = true;
		const results: typeof allResults = [];

		try {
			const totalLocations = availableLocations.length;

			for (let i = 0; i < totalLocations; i++) {
				const location = availableLocations[i];
				const startTime = performance.now();

				// Update progress message
				progressMessage = `Processing ${location} (${i + 1}/${totalLocations})...`;
				progress = (i / totalLocations) * 100;

				// Process this location
				const processingResult = await workerManager.process(
					file,
					location,
					(progressPercent) => {
						// Update progress bar for current location
						const locationProgress = (i / totalLocations) * 100;
						const currentProgress = (progressPercent / 100) * (100 / totalLocations);
						progress = locationProgress + currentProgress;
					}
				);

				const endTime = performance.now();
				const processingTime = endTime - startTime;

				// Store result
				results.push({
					locationId: location,
					average: processingResult.average,
					count: processingResult.count,
					processingTime
				});
			}

			// All processing complete
			allResults = results;
			processingAll = false;
			progress = 100;
			progressMessage = `Completed! Processed ${totalLocations} locations.`;

			// Clear progress after a short delay
			setTimeout(() => {
				progress = 0;
				progressMessage = '';
			}, 2000);

		} catch (err) {
			processingAll = false;
			progress = 0;
			progressMessage = '';
			if (err instanceof Error) {
				error = err.message;
			} else {
				error = 'An unknown error occurred during batch processing.';
			}
		}
	}

	/**
	 * Handles cancellation
	 */
	function handleCancel() {
		if (processing || processingAll) {
			workerManager.cancel();
			processing = false;
			processingAll = false;
			progress = 0;
			progressMessage = '';
			error = 'Processing cancelled.';
		}
	}

	/**
	 * Resets the form
	 */
	function handleReset() {
		file = null;
		locationId = '';
		processing = false;
		processingAll = false;
		scanning = false;
		progress = 0;
		progressMessage = '';
		result = null;
		allResults = [];
		error = null;
		locationError = null;
		warnings = [];
		availableLocations = [];
	}
</script>

<svelte:head>
	<title>DataStream CSV Processor</title>
	<meta name="description" content="Calculate average water temperature from DataStream CSV files" />
</svelte:head>

<main class="min-h-screen bg-data-bg py-8 px-4 sm:px-6 lg:px-8">
	<div class="max-w-4xl mx-auto">
		<!-- Header -->
		<header class="text-center mb-8">
			<h1 class="text-4xl font-bold text-data-text mb-2">DataStream CSV Processor</h1>
			<p class="text-data-muted">
				Calculate average water temperature from DataStream CSV files
			</p>
		</header>

		<!-- Main Content -->
		<div class="space-y-6">
			<!-- Error Messages -->
			{#if error}
				<ErrorMessage
					type="error"
					message={error}
					ondismiss={() => (error = null)}
				/>
			{/if}

			<!-- Warnings -->
			{#each warnings as warning}
				<ErrorMessage
					type="warning"
					message={warning}
					ondismiss={() => (warnings = warnings.filter((w) => w !== warning))}
				/>
			{/each}

			<!-- Input Section -->
			<div class="card">
				<h2 class="text-xl font-semibold text-data-text mb-4">Upload & Configure</h2>

				<div class="space-y-6">
					<!-- File Upload -->
					<FileUpload
						bind:file
						disabled={processing}
						onupload={handleFileUpload}
					/>

					<!-- Location Input & Process Buttons (shown only after file upload) -->
					{#if file}
						<!-- Location Input -->
						<LocationInput
							bind:value={locationId}
							{availableLocations}
							{scanning}
							disabled={processing || processingAll}
							error={locationError}
							onchange={handleLocationChange}
							onsubmit={handleProcess}
						/>

						<!-- Process Buttons -->
						<div class="flex flex-col gap-3">
						<!-- Single Location Button -->
						<button
							type="button"
							onclick={handleProcess}
							disabled={processing || processingAll || !file || !locationId}
							class="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
						>
							{processing ? 'Processing...' : 'Calculate Average Temperature'}
						</button>

						<!-- All Locations Button -->
						{#if availableLocations.length > 0}
							<button
								type="button"
								onclick={handleProcessAll}
								disabled={processing || processingAll || !file}
								class="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
							>
								{processingAll
									? `Processing All (${allResults.length}/${availableLocations.length})...`
									: `Calculate All Locations (${availableLocations.length})`}
							</button>
						{/if}

						<!-- Reset Button -->
						{#if result || allResults.length > 0 || error}
							<button
								type="button"
								onclick={handleReset}
								class="btn-outline"
							>
								Reset
							</button>
						{/if}
					</div>
					{/if}
				</div>
			</div>

			<!-- Progress Bar -->
			{#if processing || processingAll || scanning}
				<ProgressBar
					{progress}
					message={progressMessage}
					showCancel={processing || processingAll}
					oncancel={handleCancel}
				/>
			{/if}

			<!-- Single Location Results -->
			{#if result}
				<ResultsCard {result} />
			{/if}

			<!-- All Locations Results -->
			{#if allResults.length > 0}
			{@const validResults = allResults.filter(r => r.average !== null)}
			{@const totalRecords = allResults.reduce((sum, r) => sum + r.count, 0)}
			{@const avgOfAverages = validResults.length > 0
				? validResults.reduce((sum, r) => sum + (r.average || 0), 0) / validResults.length
				: null}
			{@const totalTime = allResults.reduce((sum, r) => sum + r.processingTime, 0)}
				<div class="card">
					<div class="flex items-center justify-between mb-6">
						<h2 class="text-2xl font-semibold text-data-text">
							All Locations Results
						</h2>
						<span class="text-sm text-data-muted">
							{allResults.length} location{allResults.length === 1 ? '' : 's'} processed
						</span>
					</div>

					<!-- Aggregate Statistics -->

					<div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
						<div class="bg-primary-50 rounded-lg p-4 border border-primary-200">
							<div class="text-sm font-medium text-primary-700 mb-1">Total Locations</div>
							<div class="text-2xl font-bold text-primary-900">{allResults.length}</div>
						</div>
						<div class="bg-secondary-50 rounded-lg p-4 border border-secondary-200">
							<div class="text-sm font-medium text-secondary-700 mb-1">Total Records</div>
							<div class="text-2xl font-bold text-secondary-900">{totalRecords.toLocaleString()}</div>
						</div>
						<div class="bg-accent-50 rounded-lg p-4 border border-accent-200">
							<div class="text-sm font-medium text-accent-700 mb-1">Average Temp</div>
							<div class="text-2xl font-bold text-accent-900">
								{avgOfAverages !== null ? `${avgOfAverages.toFixed(2)}°C` : 'N/A'}
							</div>
						</div>
						<div class="bg-gray-50 rounded-lg p-4 border border-gray-200">
							<div class="text-sm font-medium text-gray-700 mb-1">Total Time</div>
							<div class="text-2xl font-bold text-gray-900">{(totalTime / 1000).toFixed(2)}s</div>
						</div>
					</div>

					<!-- Results Table -->
					<div class="overflow-x-auto">
						<table class="w-full">
							<thead>
								<tr class="border-b-2 border-data-border">
									<th class="px-4 py-3 text-left text-sm font-semibold text-data-text">Location ID</th>
									<th class="px-4 py-3 text-right text-sm font-semibold text-data-text">Average Temp</th>
									<th class="px-4 py-3 text-right text-sm font-semibold text-data-text">Record Count</th>
									<th class="px-4 py-3 text-right text-sm font-semibold text-data-text">Processing Time</th>
								</tr>
							</thead>
							<tbody>
								{#each allResults as locationResult}
									<tr class="border-b border-data-border hover:bg-data-hover transition-colors">
										<td class="px-4 py-3 text-sm font-medium text-data-text">{locationResult.locationId}</td>
										<td class="px-4 py-3 text-right text-sm text-data-text">
											{locationResult.average !== null ? `${locationResult.average.toFixed(2)}°C` : 'N/A'}
										</td>
										<td class="px-4 py-3 text-right text-sm text-data-muted">
											{locationResult.count.toLocaleString()}
										</td>
										<td class="px-4 py-3 text-right text-sm text-data-muted font-mono">
											{(locationResult.processingTime / 1000).toFixed(3)}s
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				</div>
			{/if}

			<!-- Info Section -->
			<div class="card bg-primary-50 border-primary-200">
				<h3 class="text-lg font-semibold text-primary-900 mb-3">About This Tool</h3>
				<div class="text-sm text-primary-800 space-y-2">
					<p>
						This tool processes DataStream CSV files to calculate the average water temperature
						for a specific monitoring location. Location IDs are automatically detected from your file.
					</p>
					<p class="font-medium">
						Features:
					</p>
					<ul class="list-disc list-inside space-y-1 ml-2">
						<li>Auto-detects location IDs from CSV file</li>
						<li>Filters for "Temperature, water" characteristic</li>
						<li>Processes files up to 500MB</li>
						<li>Client-side processing (data never leaves your browser)</li>
					</ul>
					<p class="mt-3 text-xs text-primary-700">
						<strong>Sample Data Sources:</strong>
						<br />
						• <a href="https://doi.org/10.25976/lk09-0b65" class="underline" target="_blank" rel="noopener">DOI: 10.25976/lk09-0b65</a> (387MB)
						<br />
						• <a href="https://doi.org/10.25976/vahx-dq27" class="underline" target="_blank" rel="noopener">DOI: 10.25976/vahx-dq27</a> (638KB)
					</p>
				</div>
			</div>
		</div>

		<!-- Footer -->
		<footer class="mt-12 text-center text-sm text-data-muted">
			<p>
				Built with SvelteKit | Processes data client-side for privacy
			</p>
		</footer>
	</div>
</main>
