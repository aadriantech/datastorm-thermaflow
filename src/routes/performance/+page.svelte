<script lang="ts">
	/**
	 * Performance Testing Page
	 *
	 * Manual performance testing with real DataStream files.
	 * This runs in the browser where Web Workers are available.
	 */

	import { FileUpload, ProgressBar, ErrorMessage, LocationInput } from '$lib/components';
	import {
		validateFile,
		createCSVProcessorManager,
		formatFileSize,
		formatProcessingTime,
		hasMemoryAPI,
		captureMemorySnapshot,
		calculateMemoryDelta,
		bytesToMB
	} from '$lib/utils';

	// State
	let file = $state<File | null>(null);
	let processing = $state(false);
	let scanning = $state(false);
	let progress = $state(0);
	let progressMessage = $state('');
	let error = $state<string | null>(null);
	let availableLocations = $state<string[]>([]);
	let selectedLocation = $state<string>('');
	let testResults = $state<Array<{
		fileName: string;
		fileSize: number;
		locationId: string;
		processingTime: number;
		recordCount: number;
		average: number | null;
		throughput: number;
		memoryUsedMB: number | null;
		peakMemoryMB: number | null;
		memoryPerMB: number | null;
		fromCache?: boolean;
	}>>([]);

	// Check if memory profiling is available (browser only)
	let memoryProfilingAvailable = $state(false);

	// Initialize memory API check in browser only
	if (typeof window !== 'undefined') {
		memoryProfilingAvailable = hasMemoryAPI();
	}

	// Worker manager
	const workerManager = createCSVProcessorManager();

	async function handleFileUpload(event: { detail: { file: File } }) {
		const uploadedFile = event.detail.file;
		const validation = validateFile(uploadedFile);

		if (!validation.valid) {
			error = validation.errors[0].message;
			file = null;
			return;
		}

		file = uploadedFile;
		error = null;
		testResults = []; // Clear previous test results
		availableLocations = []; // Clear previous locations

		// Auto-scan for location IDs
		await scanFileForLocations(uploadedFile);
	}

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

			availableLocations = scanResult.locationIds;
			scanning = false;
			progress = 0;
			progressMessage = '';

			if (scanResult.count === 0) {
				error = 'No location IDs found in this file. Please select a different file.';
			}
		} catch (err) {
			scanning = false;
			progress = 0;
			progressMessage = '';
			if (err instanceof Error) {
				error = `Could not detect locations: ${err.message}`;
			}
		}
	}

	async function runBenchmark(locationId: string) {
		if (!file) {
			error = 'Please upload a file first';
			return;
		}

		processing = true;
		error = null;
		progress = 0;

		// Capture initial memory
		const memoryBefore = captureMemorySnapshot();
		let peakMemory = memoryBefore;

		try {
			const startTime = performance.now();

			// Cache enabled - first query per location will be slow, subsequent queries fast
			const processingResult = await workerManager.process(
				file,
				locationId,
				(progressPercent) => {
					progress = progressPercent;
					progressMessage = `Testing ${locationId}: ${Math.round(progressPercent)}%`;

					// Track peak memory during processing
					const currentMemory = captureMemorySnapshot();
					if (currentMemory !== null && (peakMemory === null || currentMemory > peakMemory)) {
						peakMemory = currentMemory;
					}
				}
				// useCache defaults to true
			);

			const endTime = performance.now();
			const processingTime = endTime - startTime;

			// Capture final memory
			const memoryAfter = captureMemorySnapshot();

			// Calculate throughput (MB/s)
			const fileSizeMB = file.size / 1024 / 1024;
			const processingTimeSec = processingTime / 1000;
			const throughput = fileSizeMB / processingTimeSec;

			// Calculate memory metrics
			const memoryDelta = calculateMemoryDelta(memoryBefore, memoryAfter);
			const memoryUsedMB = memoryDelta !== null ? bytesToMB(memoryDelta) : null;
			const peakMemoryMB = memoryBefore !== null && peakMemory !== null
				? bytesToMB(peakMemory - memoryBefore)
				: null;
			const memoryPerMB = memoryUsedMB !== null ? memoryUsedMB / fileSizeMB : null;

			// Add to results
			testResults = [...testResults, {
				fileName: file.name,
				fileSize: file.size,
				locationId,
				processingTime,
				recordCount: processingResult.count,
				average: processingResult.average,
				throughput,
				memoryUsedMB,
				peakMemoryMB,
				memoryPerMB,
				fromCache: processingResult.fromCache
			}];

		} catch (err) {
			error = err instanceof Error ? err.message : 'Processing failed';
		} finally {
			processing = false;
			progress = 0;
		}
	}

	async function runAllTests() {
		if (!file) {
			error = 'Please upload a file first';
			return;
		}

		if (availableLocations.length === 0) {
			error = 'No locations found to test. Please upload a valid DataStream CSV file.';
			return;
		}

		testResults = []; // Clear previous results

		for (const locationId of availableLocations) {
			await runBenchmark(locationId);
			// Small delay between tests
			await new Promise(resolve => setTimeout(resolve, 500));
		}

		error = null;
	}

	function clearResults() {
		testResults = [];
		file = null;
		error = null;
		availableLocations = [];
	}

	function exportResults() {
		const csv = [
			['File Name', 'File Size (MB)', 'Location ID', 'Processing Time (s)', 'Records Found', 'Average Temp', 'Throughput (MB/s)', 'Memory Used (MB)', 'Peak Memory (MB)', 'Memory per MB', 'Met Target (<10s)'].join(','),
			...testResults.map(r => [
				r.fileName,
				(r.fileSize / 1024 / 1024).toFixed(2),
				r.locationId,
				(r.processingTime / 1000).toFixed(3),
				r.recordCount,
				r.average?.toFixed(2) || 'N/A',
				r.fromCache ? 'Cached' : r.throughput.toFixed(2),
				r.memoryUsedMB !== null ? r.memoryUsedMB.toFixed(2) : 'N/A',
				r.peakMemoryMB !== null ? r.peakMemoryMB.toFixed(2) : 'N/A',
				r.memoryPerMB !== null ? r.memoryPerMB.toFixed(3) : 'N/A',
				r.processingTime < 10000 ? 'YES' : 'NO'
			].join(','))
		].join('\n');

		const blob = new Blob([csv], { type: 'text/csv' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = `performance-results-${Date.now()}.csv`;
		a.click();
		URL.revokeObjectURL(url);
	}
</script>

<svelte:head>
	<title>Performance Testing - ThermaFlow</title>
</svelte:head>

<main class="min-h-screen bg-data-bg py-8 px-4 sm:px-6 lg:px-8">
	<div class="max-w-6xl mx-auto">
		<!-- Header -->
		<header class="text-center mb-8">
			<h1 class="text-4xl font-bold text-data-text mb-2">Performance Testing</h1>
			<p class="text-data-muted">
				Measure real-world CSV processing performance
			</p>
		</header>

		<!-- Instructions -->
		<div class="card mb-6 bg-primary-50 border-primary-200">
			<h2 class="text-xl font-semibold text-primary-900 mb-3">How to Test</h2>
			<ol class="list-decimal list-inside space-y-2 text-sm text-primary-800">
				<li>Upload a DataStream CSV file (use files from <code class="bg-primary-100 px-1 rounded">/static/data</code>)</li>
				<li>Click "Run All Tests" to test multiple locations</li>
				<li>Or manually test individual locations</li>
				<li>Review results table below</li>
				<li>Export results to CSV for documentation</li>
			</ol>
			<p class="mt-3 text-sm font-medium text-primary-900">
				Target: Process 450MB file in &lt;10 seconds
			</p>
			<p class="mt-2 text-xs text-primary-700">
				<strong>Note:</strong> Cache is enabled. The first test per location ID shows accurate throughput (actual processing time). Subsequent tests show "Cached" instead of throughput.
			</p>

			{#if !memoryProfilingAvailable}
				<div class="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
					<p class="text-sm text-yellow-800">
						<strong>Note:</strong> Memory profiling is only available in Chrome/Edge browsers. You're currently using a browser that doesn't support the <code class="bg-yellow-100 px-1 rounded">performance.memory</code> API. Processing will work normally, but memory metrics will show as "N/A" in results.
					</p>
				</div>
			{/if}
		</div>

		<!-- Error Messages -->
		{#if error}
			<ErrorMessage
				type="error"
				message={error}
				ondismiss={() => (error = null)}
			/>
		{/if}

		<!-- File Upload -->
		<div class="card mb-6">
			<h2 class="text-xl font-semibold text-data-text mb-4">1. Upload Test File</h2>
			<FileUpload
				bind:file
				disabled={processing || scanning}
				onupload={handleFileUpload}
			/>

			{#if file && !scanning}
				<div class="mt-4 text-sm text-data-muted">
					<p><strong>File:</strong> {file.name}</p>
					<p><strong>Size:</strong> {formatFileSize(file.size)}</p>
					{#if availableLocations.length > 0}
						<p class="mt-2"><strong>Locations Found:</strong> {availableLocations.length}</p>
					{/if}
				</div>
			{/if}
		</div>

		<!-- Test Controls -->
		{#if file && !scanning && availableLocations.length > 0}
			<div class="card mb-6">
				<h2 class="text-xl font-semibold text-data-text mb-4">2. Run Tests</h2>

				<!-- Batch Testing -->
				<div class="grid grid-cols-2 gap-4 mb-6">
					<button
						onclick={runAllTests}
						disabled={processing}
						class="btn-primary disabled:opacity-50"
					>
						Run All Tests ({availableLocations.length} locations)
					</button>

					<button
						onclick={clearResults}
						disabled={processing}
						class="btn-outline"
					>
						Clear Results
					</button>
				</div>

				<!-- Manual Single Location Test -->
				<div class="border-t border-data-border pt-4">
					<h3 class="font-medium text-data-text mb-3">Manual Single Location Test</h3>

					<LocationInput
						{availableLocations}
						scanning={false}
						bind:value={selectedLocation}
						error={null}
					/>

					<button
						onclick={() => selectedLocation && runBenchmark(selectedLocation)}
						disabled={processing || !selectedLocation}
						class="btn-primary mt-4 disabled:opacity-50"
					>
						Test Selected Location
					</button>
				</div>
			</div>
		{/if}

		<!-- Progress -->
		{#if processing || scanning}
			<ProgressBar
				{progress}
				message={progressMessage}
			/>
		{/if}

		<!-- Results Table -->
		{#if testResults.length > 0}
			<div class="card">
				<div class="flex justify-between items-center mb-4">
					<h2 class="text-xl font-semibold text-data-text">3. Results</h2>
					<button
						onclick={exportResults}
						class="btn-outline text-sm"
					>
						Export to CSV
					</button>
				</div>

				<div class="overflow-x-auto">
					<table class="w-full text-sm">
						<thead class="bg-gray-50 border-b-2 border-data-border">
							<tr>
								<th class="px-4 py-3 text-left font-medium text-data-text">File</th>
								<th class="px-4 py-3 text-left font-medium text-data-text">Size</th>
								<th class="px-4 py-3 text-left font-medium text-data-text">Location ID</th>
								<th class="px-4 py-3 text-right font-medium text-data-text">Time</th>
								<th class="px-4 py-3 text-right font-medium text-data-text">Records</th>
								<th class="px-4 py-3 text-right font-medium text-data-text">Avg Temp</th>
								<th class="px-4 py-3 text-right font-medium text-data-text">Throughput</th>
								{#if memoryProfilingAvailable}
									<th class="px-4 py-3 text-right font-medium text-data-text">Memory</th>
									<th class="px-4 py-3 text-right font-medium text-data-text">Peak Mem</th>
								{/if}
								<th class="px-4 py-3 text-center font-medium text-data-text">Target Met</th>
							</tr>
						</thead>
						<tbody>
							{#each testResults as result, i}
								<tr class="{i % 2 === 0 ? 'bg-white' : 'bg-gray-50'} border-b border-data-border">
									<td class="px-4 py-3 text-data-text">{result.fileName}</td>
									<td class="px-4 py-3 text-data-text">{formatFileSize(result.fileSize)}</td>
									<td class="px-4 py-3 text-data-text font-mono text-xs">{result.locationId}</td>
									<td class="px-4 py-3 text-right font-mono {result.processingTime < 10000 ? 'text-secondary-600 font-semibold' : 'text-accent-600'}">
										{formatProcessingTime(result.processingTime)}
									</td>
									<td class="px-4 py-3 text-right text-data-text">{result.recordCount.toLocaleString()}</td>
									<td class="px-4 py-3 text-right text-data-text">
										{result.average !== null ? result.average.toFixed(2) + '°C' : 'N/A'}
									</td>
									<td class="px-4 py-3 text-right text-data-muted">
										{#if result.fromCache}
											<span class="inline-block px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium">
												Cached
											</span>
										{:else}
											{result.throughput.toFixed(2)} MB/s
										{/if}
									</td>
									{#if memoryProfilingAvailable}
										<td class="px-4 py-3 text-right text-data-muted font-mono text-xs">
											{result.memoryUsedMB !== null ? result.memoryUsedMB.toFixed(2) + ' MB' : 'N/A'}
										</td>
										<td class="px-4 py-3 text-right text-data-muted font-mono text-xs">
											{result.peakMemoryMB !== null ? result.peakMemoryMB.toFixed(2) + ' MB' : 'N/A'}
										</td>
									{/if}
									<td class="px-4 py-3 text-center">
										{#if result.processingTime < 10000}
											<span class="inline-block px-2 py-1 bg-secondary-100 text-secondary-800 rounded text-xs font-medium">
												✓ YES
											</span>
										{:else}
											<span class="inline-block px-2 py-1 bg-accent-100 text-accent-800 rounded text-xs font-medium">
												✗ NO
											</span>
										{/if}
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>

				<!-- Summary Stats -->
				<div class="mt-6 grid grid-cols-1 md:grid-cols-{memoryProfilingAvailable ? '5' : '4'} gap-4">
					<div class="bg-primary-50 border border-primary-200 rounded-lg p-4">
						<div class="text-sm text-primary-700 mb-1">Tests Run</div>
						<div class="text-2xl font-bold text-primary-900">{testResults.length}</div>
					</div>
					<div class="bg-secondary-50 border border-secondary-200 rounded-lg p-4">
						<div class="text-sm text-secondary-700 mb-1">Passed (&lt;10s)</div>
						<div class="text-2xl font-bold text-secondary-900">
							{testResults.filter(r => r.processingTime < 10000).length}
						</div>
					</div>
					<div class="bg-blue-50 border border-blue-200 rounded-lg p-4">
						<div class="text-sm text-blue-700 mb-1">Avg Throughput</div>
						<div class="text-2xl font-bold text-blue-900">
							{(testResults.reduce((sum, r) => sum + r.throughput, 0) / testResults.length).toFixed(2)} MB/s
						</div>
					</div>
					<div class="bg-purple-50 border border-purple-200 rounded-lg p-4">
						<div class="text-sm text-purple-700 mb-1">Avg Time</div>
						<div class="text-2xl font-bold text-purple-900">
							{formatProcessingTime(testResults.reduce((sum, r) => sum + r.processingTime, 0) / testResults.length)}
						</div>
					</div>
					{#if memoryProfilingAvailable}
						<div class="bg-green-50 border border-green-200 rounded-lg p-4">
							<div class="text-sm text-green-700 mb-1">Avg Memory</div>
							<div class="text-2xl font-bold text-green-900">
								{(() => {
									const validMemory = testResults.filter(r => r.memoryUsedMB !== null);
									if (validMemory.length === 0) return 'N/A';
									const avgMemory = validMemory.reduce((sum, r) => sum + (r.memoryUsedMB || 0), 0) / validMemory.length;
									return avgMemory.toFixed(2) + ' MB';
								})()}
							</div>
						</div>
					{/if}
				</div>
			</div>
		{/if}

	</div>
</main>
