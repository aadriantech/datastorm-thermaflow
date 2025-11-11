# ThermaFlow Integration Guide

This guide explains how to integrate ThermaFlow components and utilities into your existing application.

## Table of Contents

1. [Quick Start](#quick-start)
2. [Component Integration](#component-integration)
3. [Utility Functions](#utility-functions)
4. [Web Worker Integration](#web-worker-integration)
5. [Styling Integration](#styling-integration)
6. [Examples](#examples)

---

## Quick Start

### Installation

If integrating into an existing SvelteKit project:

```bash
# Install required dependencies
npm install papaparse comlink
npm install --save-dev @types/papaparse

# Copy source files
cp -r src/lib/components your-project/src/lib/
cp -r src/lib/utils your-project/src/lib/
cp -r src/lib/workers your-project/src/lib/
cp -r src/lib/types your-project/src/lib/
```

### Tailwind CSS Setup

Add ThermaFlow's custom theme to your `tailwind.config.js`:

```javascript
export default {
    content: [
        './src/**/*.{html,js,svelte,ts}',
        // Add ThermaFlow components
        './src/lib/components/**/*.svelte'
    ],
    theme: {
        extend: {
            colors: {
                // Data-focused color palette
                primary: {
                    50: '#eff6ff',
                    100: '#dbeafe',
                    200: '#bfdbfe',
                    500: '#3b82f6',
                    600: '#2563eb',
                    700: '#1d4ed8',
                    800: '#1e40af',
                    900: '#1e3a8a',
                },
                secondary: {
                    500: '#10b981',
                    600: '#059669',
                    700: '#047857',
                },
                accent: {
                    50: '#fef2f2',
                    200: '#fecaca',
                    500: '#ef4444',
                    600: '#dc2626',
                    800: '#991b1b',
                },
                data: {
                    bg: '#f9fafb',
                    text: '#111827',
                    muted: '#6b7280',
                    border: '#d1d5db',
                },
            },
        },
    },
};
```

---

## Component Integration

### FileUpload Component

**Use Case**: Upload and validate CSV files

```svelte
<script>
    import { FileUpload } from '$lib/components';
    import { validateFile } from '$lib/utils';

    let file = $state(null);
    let error = $state(null);

    function handleFileUpload(event) {
        const uploadedFile = event.detail.file;

        // Validate the file
        const validation = validateFile(uploadedFile);

        if (!validation.valid) {
            error = validation.errors[0].message;
            return;
        }

        file = uploadedFile;
        error = null;
    }
</script>

<FileUpload
    bind:file
    disabled={false}
    onupload={handleFileUpload}
/>

{#if error}
    <p class="text-red-600">{error}</p>
{/if}
```

**Props**:
- `file` (bindable): Current file or null
- `disabled`: Disable upload (default: false)
- `onupload`: Callback when file is selected

### LocationInput Component

**Use Case**: Capture and validate location ID input

```svelte
<script>
    import { LocationInput } from '$lib/components';
    import { validateLocationId } from '$lib/utils';

    let locationId = $state('');
    let locationError = $state(null);

    function handleLocationChange() {
        locationError = null;
    }

    function handleSubmit() {
        const error = validateLocationId(locationId);
        if (error) {
            locationError = error.message;
            return;
        }

        // Process the location ID
        processData(locationId);
    }
</script>

<LocationInput
    bind:value={locationId}
    error={locationError}
    disabled={false}
    onchange={handleLocationChange}
    onsubmit={handleSubmit}
/>
```

**Props**:
- `value` (bindable): Current input value
- `error`: Error message to display
- `disabled`: Disable input (default: false)
- `onchange`: Callback on value change
- `onsubmit`: Callback on Enter key press

### ProgressBar Component

**Use Case**: Show processing progress with cancel option

```svelte
<script>
    import { ProgressBar } from '$lib/components';

    let progress = $state(0);
    let message = $state('Processing...');
    let processing = $state(true);

    function handleCancel() {
        processing = false;
        // Cancel your processing logic
    }

    // Simulate progress
    const interval = setInterval(() => {
        if (progress < 100) {
            progress += 10;
            message = `Processing... ${progress}%`;
        } else {
            clearInterval(interval);
        }
    }, 500);
</script>

{#if processing}
    <ProgressBar
        {progress}
        {message}
        showCancel={true}
        oncancel={handleCancel}
    />
{/if}
```

**Props**:
- `progress`: Progress percentage (0-100)
- `message`: Status message
- `showCancel`: Show cancel button (default: false)
- `oncancel`: Callback when cancel is clicked

### ResultsCard Component

**Use Case**: Display processing results in a dashboard layout

```svelte
<script>
    import { ResultsCard } from '$lib/components';
    import type { ProcessingResult } from '$lib/types';

    let result = $state<ProcessingResult | null>(null);

    // After processing completes
    function onProcessingComplete(data) {
        result = {
            average: 8.3,
            count: 145,
            processingTimeMs: 3245,
            fileSizeBytes: 471859200,
            locationId: 'Indian Bay D-IBS'
        };
    }
</script>

{#if result}
    <ResultsCard {result} />
{/if}
```

**Props**:
- `result`: ProcessingResult object or null

### ErrorMessage Component

**Use Case**: Display errors, warnings, or info messages

```svelte
<script>
    import { ErrorMessage } from '$lib/components';

    let error = $state(null);

    function clearError() {
        error = null;
    }
</script>

{#if error}
    <ErrorMessage
        type="error"
        message={error}
        dismissible={true}
        ondismiss={clearError}
    />
{/if}
```

**Props**:
- `type`: 'error' | 'warning' | 'info'
- `message`: Message text
- `dismissible`: Allow dismissal (default: true)
- `ondismiss`: Callback when dismissed

---

## Utility Functions

### Validators

```typescript
import {
    validateFile,
    validateFileType,
    validateFileSize,
    validateLocationId,
    validateCSVHeaders
} from '$lib/utils';

// Validate entire file
const validation = validateFile(file);
if (!validation.valid) {
    console.error('Errors:', validation.errors);
}
console.log('Warnings:', validation.warnings);

// Validate specific aspects
const typeError = validateFileType(file);
const sizeResult = validateFileSize(file, 500 * 1024 * 1024);  // Max 500MB
const locationError = validateLocationId('Indian Bay D-IBS');
const headerError = validateCSVHeaders(['CharacteristicName', 'ResultValue', 'MonitoringLocationID']);
```

### Calculator Functions

```typescript
import {
    parseNumericValue,
    calculateAverage,
    formatNumber,
    formatFileSize,
    formatProcessingTime
} from '$lib/utils';

// Parse temperature values from DataStream format
const temp = parseNumericValue('8.3 deg C');  // Returns 8.3
const nullValue = parseNumericValue('Not Detected');  // Returns null

// Calculate average
const avg = calculateAverage(835.5, 100);  // Returns 8.36

// Format for display
const formatted = formatNumber(8.356);  // Returns "8.36"
const size = formatFileSize(471859200);  // Returns "450 MB"
const time = formatProcessingTime(3245);  // Returns "3.2s"
```

---

## Web Worker Integration

### Basic Usage

```typescript
import { createCSVProcessorManager } from '$lib/utils';
import type { ProcessingResult } from '$lib/types';

// Create worker manager
const workerManager = createCSVProcessorManager();

// Process CSV file
async function processCSV(file: File, locationId: string) {
    try {
        const result: ProcessingResult = await workerManager.process(
            file,
            locationId,
            (progress, bytesProcessed, totalBytes) => {
                console.log(`Progress: ${progress}%`);
                // Update UI with progress
            }
        );

        console.log('Average temperature:', result.average);
        console.log('Records processed:', result.count);
        console.log('Processing time:', result.processingTimeMs, 'ms');
    } catch (error) {
        console.error('Processing failed:', error);
    }
}

// Clean up when done
workerManager.terminate();
```

### Cancel Processing

```typescript
// Cancel ongoing processing
workerManager.cancel();
```

### Custom Worker Configuration

If you need to customize the worker behavior:

```typescript
// src/lib/workers/customProcessor.worker.ts
import { processCSV } from './csvProcessor.worker';

self.onmessage = async (event) => {
    const { file, locationId } = event.data;

    // Add custom pre-processing
    console.log('Starting custom processing...');

    // Use the core processor
    const result = await processCSV(file, locationId);

    // Add custom post-processing
    result.customField = 'custom value';

    self.postMessage({ type: 'complete', result });
};
```

---

## Styling Integration

### Using Pre-built Styles

ThermaFlow components use Tailwind utility classes. If you're using Tailwind, they'll work out of the box.

### Custom Styling

Each component accepts standard Svelte class props:

```svelte
<FileUpload
    class="my-4 max-w-2xl"
    bind:file
    onupload={handleUpload}
/>
```

### CSS Variables

If not using Tailwind, define these CSS variables:

```css
:root {
    --color-primary-500: #3b82f6;
    --color-primary-600: #2563eb;
    --color-secondary-500: #10b981;
    --color-accent-500: #ef4444;
    --color-data-bg: #f9fafb;
    --color-data-text: #111827;
    --color-data-muted: #6b7280;
    --color-data-border: #d1d5db;
}
```

---

## Examples

### Complete Integration Example

```svelte
<!-- YourApp.svelte -->
<script lang="ts">
    import {
        FileUpload,
        LocationInput,
        ProgressBar,
        ResultsCard,
        ErrorMessage
    } from '$lib/components';
    import {
        validateFile,
        validateLocationId,
        createCSVProcessorManager
    } from '$lib/utils';
    import type { ProcessingResult } from '$lib/types';

    // State
    let file = $state<File | null>(null);
    let locationId = $state('');
    let processing = $state(false);
    let progress = $state(0);
    let result = $state<ProcessingResult | null>(null);
    let error = $state<string | null>(null);

    // Worker manager
    const workerManager = createCSVProcessorManager();

    // Handlers
    function handleFileUpload(event: { detail: { file: File } }) {
        const validation = validateFile(event.detail.file);

        if (!validation.valid) {
            error = validation.errors[0].message;
            return;
        }

        file = event.detail.file;
        error = null;
    }

    async function handleProcess() {
        if (!file) return;

        const locError = validateLocationId(locationId);
        if (locError) {
            error = locError.message;
            return;
        }

        processing = true;
        error = null;

        try {
            result = await workerManager.process(
                file,
                locationId,
                (prog) => { progress = prog; }
            );
        } catch (err) {
            error = err instanceof Error ? err.message : 'Processing failed';
        } finally {
            processing = false;
        }
    }
</script>

<div class="max-w-4xl mx-auto p-6">
    <h1 class="text-3xl font-bold mb-6">Temperature Analyzer</h1>

    {#if error}
        <ErrorMessage
            type="error"
            message={error}
            ondismiss={() => error = null}
        />
    {/if}

    <div class="space-y-6">
        <FileUpload
            bind:file
            disabled={processing}
            onupload={handleFileUpload}
        />

        <LocationInput
            bind:value={locationId}
            disabled={processing}
            onsubmit={handleProcess}
        />

        <button
            onclick={handleProcess}
            disabled={processing || !file || !locationId}
            class="btn-primary"
        >
            {processing ? 'Processing...' : 'Calculate Average'}
        </button>
    </div>

    {#if processing}
        <ProgressBar
            {progress}
            message="Processing CSV..."
            showCancel={true}
            oncancel={() => workerManager.cancel()}
        />
    {/if}

    {#if result}
        <ResultsCard {result} />
    {/if}
</div>
```

### Using Just the Utilities

If you only need the processing logic without the UI:

```typescript
import { createCSVProcessorManager } from '$lib/utils';

async function analyzeTemperature(file: File, locationId: string) {
    const manager = createCSVProcessorManager();

    try {
        const result = await manager.process(file, locationId);

        return {
            averageTemp: result.average,
            recordCount: result.count,
            processingTime: result.processingTimeMs
        };
    } finally {
        manager.terminate();
    }
}
```

### Integration with Existing Forms

```svelte
<script>
    import { FileUpload, LocationInput } from '$lib/components';

    let formData = $state({
        file: null,
        locationId: '',
        notes: ''
    });

    function handleSubmit() {
        // formData.file and formData.locationId are ready to use
        console.log('Submitting:', formData);
    }
</script>

<form onsubmit={handleSubmit}>
    <FileUpload bind:file={formData.file} />
    <LocationInput bind:value={formData.locationId} />

    <textarea bind:value={formData.notes} />

    <button type="submit">Submit</button>
</form>
```

---

## Best Practices

### 1. Error Handling

Always validate inputs before processing:

```typescript
const fileValidation = validateFile(file);
if (!fileValidation.valid) {
    // Handle errors
    return;
}

const locationError = validateLocationId(locationId);
if (locationError) {
    // Handle error
    return;
}
```

### 2. Worker Cleanup

Always terminate workers when done:

```typescript
import { onDestroy } from 'svelte';

const workerManager = createCSVProcessorManager();

onDestroy(() => {
    workerManager.terminate();
});
```

### 3. Progress Updates

Provide progress feedback for large files:

```typescript
workerManager.process(
    file,
    locationId,
    (progress, bytesProcessed, totalBytes) => {
        // Update UI
        progressMessage = `Processed ${formatFileSize(bytesProcessed)} of ${formatFileSize(totalBytes)}`;
    }
);
```

### 4. Type Safety

Use TypeScript interfaces for type safety:

```typescript
import type { ProcessingResult, ValidationError } from '$lib/types';

function handleResult(result: ProcessingResult) {
    // TypeScript ensures correct structure
}
```

---

## Troubleshooting

### Component Not Rendering

Ensure Tailwind CSS is properly configured and includes the component paths.

### Worker Not Processing

Check that the worker file is accessible:
```typescript
// vite.config.ts
export default {
    worker: {
        format: 'es'
    }
}
```

### Type Errors

Ensure all type definitions are imported:
```typescript
import type { ProcessingResult } from '$lib/types';
```

### Performance Issues

For very large files (>500MB):
- Increase chunk size in PapaParse configuration
- Consider showing a warning for files over the recommended size

---

## Support

For issues or questions:
1. Check the [API Documentation](./API.md)
2. Review the [Architecture Guide](./ARCHITECTURE.md)
3. Examine the [example implementation](../src/routes/+page.svelte)

---

## Migration Guide

### From Version 1.x to 2.x

If upgrading from an earlier version:

1. **Event Handlers**: Changed from `on:event` to callback props
   ```svelte
   <!-- Old -->
   <FileUpload on:upload={handler} />

   <!-- New -->
   <FileUpload onupload={handler} />
   ```

2. **Svelte 5 Runes**: Use new reactive syntax
   ```svelte
   <!-- Old -->
   let file;
   $: processing = file !== null;

   <!-- New -->
   let file = $state(null);
   let processing = $derived(file !== null);
   ```

3. **Type Imports**: Import types separately
   ```typescript
   // Old
   import { ProcessingResult } from '$lib/types';

   // New
   import type { ProcessingResult } from '$lib/types';
   ```
