# ThermaFlow API Reference

Complete API documentation for all components, utilities, types, and workers.

## Table of Contents

- [Components](#components)
- [Utilities](#utilities)
- [Types](#types)
- [Workers](#workers)

---

## Components

### FileUpload

File upload component with drag-and-drop support and validation.

**Import**:
```typescript
import { FileUpload } from '$lib/components';
```

**Props**:
| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `file` | `File \| null` | `null` | Current selected file (bindable) |
| `disabled` | `boolean` | `false` | Disable file selection |
| `onupload` | `(event: { detail: { file: File } }) => void` | `undefined` | Callback when file is selected |

**Example**:
```svelte
<FileUpload
    bind:file
    disabled={false}
    onupload={(e) => console.log('File:', e.detail.file)}
/>
```

---

### LocationInput

Text input for capturing and validating location IDs.

**Import**:
```typescript
import { LocationInput } from '$lib/components';
```

**Props**:
| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `value` | `string` | `''` | Current input value (bindable) |
| `error` | `string \| null` | `null` | Error message to display |
| `disabled` | `boolean` | `false` | Disable the input |
| `onchange` | `() => void` | `undefined` | Callback on value change |
| `onsubmit` | `() => void` | `undefined` | Callback on Enter key |

**Example**:
```svelte
<LocationInput
    bind:value={locationId}
    error={errorMessage}
    disabled={false}
    onchange={() => clearError()}
    onsubmit={() => handleSubmit()}
/>
```

---

### ProgressBar

Animated progress bar with optional cancel functionality.

**Import**:
```typescript
import { ProgressBar } from '$lib/components';
```

**Props**:
| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `progress` | `number` | - | Progress percentage (0-100) |
| `message` | `string` | - | Status message |
| `showCancel` | `boolean` | `false` | Show cancel button |
| `oncancel` | `() => void` | `undefined` | Callback when cancel clicked |

**Example**:
```svelte
<ProgressBar
    progress={75}
    message="Processing... 75%"
    showCancel={true}
    oncancel={() => cancelProcessing()}
/>
```

---

### ResultsCard

Dashboard-style card for displaying processing results.

**Import**:
```typescript
import { ResultsCard } from '$lib/components';
```

**Props**:
| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `result` | `ProcessingResult \| null` | - | Processing result to display |

**Example**:
```svelte
<ResultsCard
    result={{
        average: 8.3,
        count: 145,
        processingTimeMs: 3245,
        fileSizeBytes: 471859200,
        locationId: 'Indian Bay D-IBS'
    }}
/>
```

---

### ErrorMessage

Alert component for errors, warnings, and info messages.

**Import**:
```typescript
import { ErrorMessage } from '$lib/components';
```

**Props**:
| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `type` | `'error' \| 'warning' \| 'info'` | `'error'` | Message severity |
| `message` | `string` | - | Message text |
| `dismissible` | `boolean` | `true` | Allow dismissal |
| `ondismiss` | `() => void` | `undefined` | Callback when dismissed |

**Example**:
```svelte
<ErrorMessage
    type="error"
    message="File validation failed"
    dismissible={true}
    ondismiss={() => clearError()}
/>
```

---

## Utilities

### Validators

#### `validateFile(file: File): FileValidation`

Comprehensive file validation combining type and size checks.

**Parameters**:
- `file`: File object to validate

**Returns**: `FileValidation`
```typescript
{
    valid: boolean;
    errors: ValidationError[];
    warnings: string[];
}
```

**Example**:
```typescript
const validation = validateFile(file);
if (!validation.valid) {
    console.error('Errors:', validation.errors);
}
if (validation.warnings.length > 0) {
    console.warn('Warnings:', validation.warnings);
}
```

---

#### `validateFileType(file: File): ValidationError | null`

Validates file type (CSV only).

**Accepted Types**:
- Extensions: `.csv`, `.txt`
- MIME types: `text/csv`, `application/csv`, `text/plain`

**Returns**: `ValidationError` or `null` if valid

**Example**:
```typescript
const error = validateFileType(file);
if (error) {
    console.error(error.message); // "Please upload a CSV file"
}
```

---

#### `validateFileSize(file: File, maxSize?: number): { error: ValidationError | null, warnings: string[] }`

Validates file size with configurable limits.

**Parameters**:
- `file`: File to validate
- `maxSize`: Maximum size in bytes (default: 500MB)

**Returns**:
```typescript
{
    error: ValidationError | null;
    warnings: string[];  // Warnings for files >100MB
}
```

**Example**:
```typescript
const result = validateFileSize(file, 500 * 1024 * 1024);
if (result.error) {
    console.error(result.error.message);
}
if (result.warnings.length > 0) {
    console.warn(result.warnings); // "Large file detected (150 MB)"
}
```

---

#### `validateLocationId(locationId: string): ValidationError | null`

Validates monitoring location ID.

**Rules**:
- Not empty
- Max length: 200 characters
- Trims whitespace

**Example**:
```typescript
const error = validateLocationId('Indian Bay D-IBS');
if (error) {
    console.error(error.message);
}
```

---

#### `validateCSVHeaders(headers: string[]): ValidationError | null`

Validates that CSV contains required columns.

**Required Columns**:
- `CharacteristicName`
- `ResultValue`
- `MonitoringLocationID`

**Example**:
```typescript
const headers = ['CharacteristicName', 'ResultValue', 'MonitoringLocationID'];
const error = validateCSVHeaders(headers);
```

---

### Calculator Functions

#### `parseNumericValue(resultValueString: string): number | null`

Extracts numeric temperature value from DataStream format.

**Handles**:
- Values with units: `"8.3 deg C"` → `8.3`
- Plain numbers: `"10.5"` → `10.5`
- Negative values: `"-5.2 deg C"` → `-5.2`
- Invalid values: `"Not Detected"` → `null`

**Example**:
```typescript
const temp1 = parseNumericValue('8.3 deg C');      // 8.3
const temp2 = parseNumericValue('10.7 mg/L');      // 10.7
const temp3 = parseNumericValue('Not Detected');   // null
const temp4 = parseNumericValue('');               // null
```

---

#### `calculateAverage(sum: number, count: number): number | null`

Calculates average with proper rounding.

**Rules**:
- Returns `null` if count is 0
- Rounds to 2 decimal places

**Example**:
```typescript
const avg1 = calculateAverage(835.5, 100);  // 8.36
const avg2 = calculateAverage(10, 3);       // 3.33
const avg3 = calculateAverage(100, 0);      // null
```

---

#### `formatNumber(value: number | null): string`

Formats number to 2 decimal places.

**Example**:
```typescript
formatNumber(8.3);      // "8.30"
formatNumber(10);       // "10.00"
formatNumber(null);     // "N/A"
```

---

#### `formatFileSize(bytes: number): string`

Formats file size in human-readable format.

**Example**:
```typescript
formatFileSize(500);              // "500 Bytes"
formatFileSize(1024);             // "1 KB"
formatFileSize(1048576);          // "1 MB"
formatFileSize(387 * 1024 * 1024);  // "387 MB"
```

---

#### `formatProcessingTime(milliseconds: number): string`

Formats processing time in human-readable format.

**Example**:
```typescript
formatProcessingTime(250);    // "250ms"
formatProcessingTime(1500);   // "1.5s"
formatProcessingTime(75000);  // "1.3min"
```

---

### Worker Manager

#### `createCSVProcessorManager(): CSVProcessorManager`

Creates a worker manager for CSV processing.

**Returns**: `CSVProcessorManager` instance

**Example**:
```typescript
const manager = createCSVProcessorManager();

// Use the manager
const result = await manager.process(file, locationId);

// Clean up
manager.terminate();
```

---

#### `CSVProcessorManager.process(file: File, locationId: string, onProgress?: ProgressCallback): Promise<ProcessingResult>`

Processes CSV file in Web Worker.

**Parameters**:
- `file`: CSV file to process
- `locationId`: MonitoringLocationID to filter by
- `onProgress`: Optional progress callback

**Progress Callback**:
```typescript
type ProgressCallback = (
    progress: number,        // 0-100
    bytesProcessed: number,
    totalBytes: number
) => void;
```

**Returns**: Promise<ProcessingResult>

**Example**:
```typescript
try {
    const result = await manager.process(
        file,
        'Indian Bay D-IBS',
        (progress, bytes, total) => {
            console.log(`${progress}% complete`);
        }
    );

    console.log('Average:', result.average);
    console.log('Count:', result.count);
} catch (error) {
    console.error('Processing failed:', error);
}
```

---

#### `CSVProcessorManager.cancel(): void`

Cancels ongoing processing.

**Example**:
```typescript
manager.cancel();
```

---

#### `CSVProcessorManager.terminate(): void`

Terminates the Web Worker and frees resources.

**Example**:
```typescript
manager.terminate();
```

---

## Types

### ProcessingResult

Result of CSV processing operation.

```typescript
interface ProcessingResult {
    /** Calculated average temperature (rounded to 2 decimals) */
    average: number | null;

    /** Number of matching records */
    count: number;

    /** Processing time in milliseconds */
    processingTimeMs: number;

    /** File size in bytes */
    fileSizeBytes: number;

    /** Location ID used for filtering */
    locationId: string;
}
```

---

### FileValidation

Result of file validation.

```typescript
interface FileValidation {
    /** Whether file is valid */
    valid: boolean;

    /** Array of validation errors */
    errors: ValidationError[];

    /** Array of warning messages */
    warnings: string[];
}
```

---

### ValidationError

Individual validation error.

```typescript
interface ValidationError {
    /** Error code for programmatic handling */
    code: string;

    /** Human-readable error message */
    message: string;

    /** Field that failed validation */
    field?: string;
}
```

**Error Codes**:
- `INVALID_FILE_TYPE`: File is not CSV
- `EMPTY_FILE`: File has zero bytes
- `FILE_TOO_LARGE`: File exceeds size limit
- `MISSING_LOCATION_ID`: Location ID is empty
- `LOCATION_ID_TOO_LONG`: Location ID exceeds 200 characters
- `MISSING_REQUIRED_COLUMNS`: CSV missing required columns

---

### DataStreamRecord

Single row from DataStream CSV.

```typescript
interface DataStreamRecord {
    /** Type of characteristic (e.g., "Temperature, water") */
    CharacteristicName: string;

    /** Measured value with optional unit (e.g., "8.3 deg C") */
    ResultValue: string;

    /** Monitoring location identifier */
    MonitoringLocationID: string;

    /** Other optional fields */
    [key: string]: string;
}
```

---

### WorkerMessage

Message sent to/from Web Worker.

```typescript
type WorkerMessage =
    | { type: 'progress'; progress: number; bytesProcessed: number; totalBytes: number }
    | { type: 'complete'; result: ProcessingResult }
    | { type: 'error'; error: string };
```

---

### ProcessingInput

Input data for CSV processing.

```typescript
interface ProcessingInput {
    /** CSV file to process */
    file: File;

    /** Location ID to filter by */
    locationId: string;
}
```

---

## Workers

### csvProcessor.worker.ts

Web Worker that processes CSV files.

**Input**: `PostMessage<ProcessingInput>`
```typescript
{
    file: File;
    locationId: string;
}
```

**Output**: `PostMessage<WorkerMessage>`

**Progress Messages**:
```typescript
{
    type: 'progress';
    progress: number;         // 0-100
    bytesProcessed: number;
    totalBytes: number;
}
```

**Success Message**:
```typescript
{
    type: 'complete';
    result: ProcessingResult;
}
```

**Error Message**:
```typescript
{
    type: 'error';
    error: string;
}
```

**Example Usage** (managed by WorkerManager):
```typescript
// Handled automatically by CSVProcessorManager
const worker = new Worker('./csvProcessor.worker.ts');

worker.postMessage({ file, locationId });

worker.onmessage = (event) => {
    const message = event.data;

    switch (message.type) {
        case 'progress':
            console.log(`Progress: ${message.progress}%`);
            break;

        case 'complete':
            console.log('Result:', message.result);
            break;

        case 'error':
            console.error('Error:', message.error);
            break;
    }
};
```

---

## Constants

### File Validation

```typescript
const MAX_FILE_SIZE = 500 * 1024 * 1024;  // 500 MB
const WARN_FILE_SIZE = 100 * 1024 * 1024;  // 100 MB
const MAX_LOCATION_ID_LENGTH = 200;
```

### Required CSV Columns

```typescript
const REQUIRED_COLUMNS = [
    'CharacteristicName',
    'ResultValue',
    'MonitoringLocationID'
];
```

### Characteristic Filter

```typescript
const TARGET_CHARACTERISTIC = 'Temperature, water';
```

---

## Error Handling

All async functions can throw errors. Always use try-catch:

```typescript
try {
    const result = await manager.process(file, locationId);
    // Handle success
} catch (error) {
    if (error instanceof Error) {
        console.error('Processing failed:', error.message);
    }
    // Handle error
}
```

**Common Errors**:
- `"Invalid CSV file"`: File structure is invalid
- `"Missing required columns"`: CSV doesn't have required headers
- `"Processing cancelled"`: User cancelled the operation
- `"Worker terminated"`: Worker was terminated during processing

---

## Performance Characteristics

### Time Complexity

| Function | Complexity | Notes |
|----------|------------|-------|
| `processCSV` | O(n) | Single pass through all rows |
| `validateFile` | O(1) | Only checks metadata |
| `parseNumericValue` | O(1) | Regex matching |
| `calculateAverage` | O(1) | Simple division |

### Space Complexity

| Function | Complexity | Notes |
|----------|------------|-------|
| `processCSV` | O(1) | Accumulator pattern, no arrays |
| `validateCSV Headers` | O(k) | k = number of headers (small) |
| All formatters | O(1) | String manipulation |

### Benchmarks

| Operation | File Size | Time | Memory |
|-----------|-----------|------|--------|
| Validate file | Any | <1ms | <1MB |
| Process CSV | 653 KB | ~150ms | ~5MB |
| Process CSV | 387 MB | ~8s | ~50MB |

---

## Browser Compatibility

| Feature | Chrome | Firefox | Safari | Edge |
|---------|--------|---------|--------|------|
| Web Workers | ✅ 88+ | ✅ 85+ | ✅ 14+ | ✅ 88+ |
| File API | ✅ 88+ | ✅ 85+ | ✅ 14+ | ✅ 88+ |
| Streams API | ✅ 88+ | ✅ 85+ | ✅ 14.1+ | ✅ 88+ |

---

## TypeScript Support

All functions and components are fully typed. Enable strict mode in `tsconfig.json`:

```json
{
    "compilerOptions": {
        "strict": true,
        "noUncheckedIndexedAccess": true,
        "noImplicitReturns": true
    }
}
```

Import types separately:
```typescript
import type { ProcessingResult, FileValidation } from '$lib/types';
```

---

## Changelog

### Version 1.0.0
- Initial release
- CSV processing with Web Workers
- 5 reusable components
- Comprehensive validation utilities
- Full TypeScript support
- 81% test coverage

---

## License

ISC

---

## See Also

- [Architecture Guide](./ARCHITECTURE.md) - System design and algorithms
- [Integration Guide](./INTEGRATION.md) - How to integrate into your app
- [GitHub Repository](https://github.com/yourusername/thermaflow) - Source code
