# Performance Testing Guide

This guide explains how to test and validate the performance of the ThermaFlow CSV processor.

## Table of Contents

- [Overview](#overview)
- [Performance Targets](#performance-targets)
- [Testing Prerequisites](#testing-prerequisites)
- [Manual Performance Testing](#manual-performance-testing)
- [Automated Performance Testing](#automated-performance-testing)
- [Interpreting Results](#interpreting-results)
- [Regression Testing](#regression-testing)
- [Troubleshooting](#troubleshooting)

## Overview

ThermaFlow uses several performance optimizations:
- **In-memory file data caching**: 8x faster multi-location queries
- **Worker pooling**: Eliminates 50-100ms overhead per operation
- **O(1) LRU cache eviction**: Efficient memory management
- **Streaming CSV parser**: Memory-efficient processing

### Key Performance Metrics

| Metric | Target | Current |
|--------|--------|---------|
| Single location (387MB) | <5 seconds | ~4.2s |
| 10 locations (387MB) | <50 seconds | ~5s (8x improvement) |
| Worker overhead | Minimal | ~0ms (pooled) |
| Memory usage | <500MB | ~200-400MB |
| Cache hit time | <500ms | ~100ms |

## Performance Targets

### File Processing Targets

- **Small files (<1MB)**: <200ms per location
- **Medium files (1-100MB)**: <2 seconds per location
- **Large files (100-500MB)**: <5 seconds per location
- **Multi-location queries**: First location + 100ms per additional location

### Memory Targets

- **Cache memory limit**: 500MB (configurable)
- **Cache efficiency**: >90% hit rate for repeated queries
- **Memory estimation accuracy**: ±10%

### System Targets

- **Worker pool size**: 3 workers maximum
- **Worker creation overhead**: <10ms with pooling
- **TTL**: 30 minutes default
- **LRU eviction**: O(1) constant time

## Testing Prerequisites

### Required Software

- Node.js 18+ and npm
- Docker and Docker Compose (for containerized testing)
- Modern web browser (Chrome, Firefox, or Safari)

### Test Data Files

ThermaFlow includes two real DataStream CSV files:

1. **Large file** (387MB): `static/data/doi.org_10.25976_lk09-0b65.csv`
   - ~6 million temperature readings
   - 50+ monitoring locations
   - Ideal for stress testing

2. **Small file** (638KB): `static/data/doi.org_10.25976_vahx-dq27.csv`
   - ~10,000 temperature readings
   - 10+ monitoring locations
   - Ideal for quick validation

### Environment Setup

```bash
# Start development server
docker compose up dev

# Verify server running
open http://localhost:5173
```

## Manual Performance Testing

### Using the Performance Testing Page

The application includes a dedicated performance testing page at `/performance`.

#### Step 1: Navigate to Performance Page

```bash
# Open in browser
open http://localhost:5173/performance
```

#### Step 2: Upload Test File

1. Click "Upload CSV File" or drag and drop
2. Select test file (e.g., `static/data/doi.org_10.25976_lk09-0b65.csv`)
3. Wait for location scanning to complete (~1.5s for 387MB)

#### Step 3: Run Single Location Test

1. Select a location from the dropdown
2. Click "Test Single Location"
3. Record the processing time displayed
4. Verify result is correct

#### Step 4: Run Batch Tests

1. Click "Run All Tests" to test all discovered locations
2. Wait for all tests to complete
3. Review results table with metrics:
   - Location ID
   - Average temperature
   - Record count
   - Processing time
   - Status (pass/fail based on <5s target)

#### Step 5: Export Results

1. Click "Export Results to CSV"
2. Save to `docs/performance-results/[date]-[browser]-[file-size].csv`
3. Example: `2025-01-09-chrome-387mb.csv`

### Test Scenarios

#### Scenario 1: First-Time Processing (Cache Miss)

**Purpose**: Measure baseline performance without cache

```
1. Upload file
2. Clear cache (if testing after other operations)
3. Select first location
4. Click "Test Single Location"
5. Record time (should be ~4s for 387MB)
```

**Expected Results:**
- 387MB file: 3-5 seconds
- 638KB file: <200ms

#### Scenario 2: Cached Query (Cache Hit)

**Purpose**: Measure cache performance

```
1. Run Scenario 1 first (to populate cache)
2. Select different location from same file
3. Click "Test Single Location"
4. Record time (should be ~100ms)
```

**Expected Results:**
- Any file size: <500ms
- Typically: ~100ms

#### Scenario 3: Multi-Location Sequential

**Purpose**: Measure worker pooling benefit

```
1. Upload file
2. Click "Run All Tests"
3. Record total time
4. Calculate: total_time / location_count
```

**Expected Results:**
- First location: ~4s (indexes file)
- Additional locations: ~100ms each
- 10 locations: ~5s total (8x faster than without cache)

#### Scenario 4: Memory Usage

**Purpose**: Verify memory stays within limits

```
1. Upload 387MB file
2. Run all tests
3. Click "Cache Statistics" (if available)
4. Verify memory usage <500MB
```

**Expected Results:**
- 387MB file cached: ~200-400MB memory
- Within 500MB limit
- Estimation accuracy: ±10%

### Browser-Specific Testing

Test across browsers to ensure consistent performance:

```bash
# Chrome
open -a "Google Chrome" http://localhost:5173/performance

# Firefox
open -a Firefox http://localhost:5173/performance

# Safari
open -a Safari http://localhost:5173/performance
```

**Run same test scenarios in each browser and compare results.**

### Recording Results

Create a CSV file with results:

```csv
Date,Browser,File,FileSize,LocationCount,TotalTime,AvgPerLocation,CacheHitTime,MemoryUsage,Notes
2025-01-09,Chrome,lk09-0b65,387MB,50,245s,4.9s,95ms,350MB,First run - cache miss
2025-01-09,Chrome,lk09-0b65,387MB,10,5.2s,520ms,98ms,350MB,Second run - cache hit
2025-01-09,Firefox,lk09-0b65,387MB,50,252s,5.0s,110ms,380MB,First run
```

Save to: `docs/performance-results/[date]-manual-tests.csv`

## Automated Performance Testing

### Unit Test Benchmarks

Run performance benchmarks via automated tests:

```bash
# Run all tests (includes performance validation)
npm test

# Run specific performance tests
npm test -- tests/performance/
```

### E2E Performance Tests

Add Playwright tests for browser-based performance validation:

```typescript
// tests/e2e/performance.test.ts
test('should process 387MB file in under 5 seconds', async ({ page }) => {
  await page.goto('/');

  const filePath = path.join(__dirname, '../../static/data/doi.org_10.25976_lk09-0b65.csv');
  await page.locator('input[type="file"]').setInputFiles(filePath);

  // Wait for location scan
  await page.waitForSelector('select option', { timeout: 10000 });

  // Select first location
  await page.selectOption('select', { index: 1 });

  // Start timer
  const startTime = Date.now();

  // Process
  await page.click('button:has-text("Calculate Average Temperature")');

  // Wait for results
  await page.waitForSelector('[data-testid="results"]', { timeout: 10000 });

  // End timer
  const duration = Date.now() - startTime;

  // Verify performance
  expect(duration).toBeLessThan(5000);
});
```

Run with:

```bash
npm run test:e2e
```

## Interpreting Results

### Understanding Performance Metrics

#### Processing Time

- **<1s**: Excellent (cached or small file)
- **1-5s**: Good (within target for large files)
- **5-10s**: Acceptable (large file, first query)
- **>10s**: Investigate (possible issue)

#### Cache Hit Rate

Calculate from multiple runs:

```
Cache Hit Rate = (Cached Queries / Total Queries) * 100
```

- **>90%**: Excellent
- **70-90%**: Good
- **<70%**: Investigate cache eviction

#### Memory Usage

- **<500MB**: Excellent (within limit)
- **500-600MB**: Monitor (approaching limit)
- **>600MB**: Investigate (over limit, eviction should occur)

### Performance Indicators

#### Green Flags ✅

- Processing time <5s for large files
- Cache hit time <500ms
- Memory usage <500MB
- Worker pool showing reuse
- No errors or warnings

#### Yellow Flags ⚠️

- Processing time 5-10s
- Cache hit time 500ms-1s
- Memory usage 400-500MB
- Occasional cache evictions
- Minor timing variations

#### Red Flags 🚨

- Processing time >10s consistently
- Cache hit time >1s
- Memory usage >500MB
- Frequent cache evictions
- Errors during processing
- Browser freezing/unresponsive

### Regression Detection

Compare results against baseline:

```bash
# Save baseline results
cp docs/performance-results/current.csv docs/performance-results/baseline.csv

# After changes, compare
diff docs/performance-results/baseline.csv docs/performance-results/current.csv
```

**Regression criteria:**
- Processing time increased >20%
- Memory usage increased >30%
- Cache hit rate decreased >10%
- Any new errors introduced

## Regression Testing

### Before Each Release

1. **Run full test suite**:
   ```bash
   npm test
   npm run test:e2e
   ```

2. **Manual performance validation**:
   - Test both large and small files
   - Test cache hit and miss scenarios
   - Test multiple locations
   - Test in all supported browsers

3. **Record results**:
   - Save to `docs/performance-results/[version]-[date].csv`
   - Compare against previous version
   - Document any regressions

4. **Update baselines** (if performance improved):
   ```bash
   cp docs/performance-results/v2.0.0-2025-01-09.csv docs/performance-results/baseline.csv
   ```

### Continuous Integration

Add performance checks to CI/CD:

```yaml
# .github/workflows/ci.yml
- name: Performance Regression Test
  run: |
    npm test -- tests/performance/
    # Fail if performance decreased >20%
```

### Performance Budget

Set and enforce performance budgets:

| Metric | Budget | Hard Limit |
|--------|--------|------------|
| Processing time (387MB) | <5s | <10s |
| Cache hit time | <500ms | <1s |
| Memory usage | <500MB | <600MB |
| Worker pool size | ≤3 | ≤5 |

## Troubleshooting

### Slow Processing Times

**Symptom**: Processing takes >10s for 387MB file

**Possible Causes:**
1. Cache not working (check cache stats)
2. Worker not being pooled (check pool stats)
3. Browser under memory pressure
4. File corruption or unusual format

**Solutions:**
```bash
# Clear cache and try again
manager.clearCache()

# Check cache stats
const stats = manager.getCacheStats()
console.log('Cache entries:', stats.entries)

# Check pool stats
const poolStats = manager.getWorkerPoolStats()
console.log('Pooled workers:', poolStats.pooled)

# Check browser console for errors
```

### High Memory Usage

**Symptom**: Memory usage >500MB

**Possible Causes:**
1. Multiple large files cached
2. Memory estimation inaccurate
3. Cache not evicting properly

**Solutions:**
```bash
# Check cache size
const stats = manager.getCacheStats()
console.log('Memory usage:', stats.memoryUsageMB, 'MB')

# Manually clear cache
manager.clearCache()

# Reduce cache limit
new CSVProcessorManager({
  maxMemoryBytes: 300 * 1024 * 1024 // 300MB
})
```

### Cache Not Hitting

**Symptom**: Every query shows same processing time

**Possible Causes:**
1. Cache disabled (`useCache: false`)
2. File changing between requests
3. TTL expiring
4. Cache evicted due to memory

**Solutions:**
```bash
# Verify cache enabled
manager.process(file, locationId, undefined, true) // true = use cache

# Check cache entries
const stats = manager.getCacheStats()
console.log('Entries:', stats.entries) // Should be >0

# Check TTL settings
new CSVProcessorManager({
  ttlMs: 60 * 60 * 1000 // 1 hour
})
```

### Worker Pool Not Reusing

**Symptom**: getWorkerPoolStats() shows 0 pooled workers

**Possible Causes:**
1. Workers being terminated instead of pooled
2. Pool size limit reached
3. Operations not completing

**Solutions:**
```bash
# Check pool stats after operation
const result = await manager.process(file, locationId)
const stats = manager.getWorkerPoolStats()
console.log('Pooled:', stats.pooled) // Should be 1

# Verify max not exceeded
console.log('Max:', stats.max) // Should be 3
```

### Browser-Specific Issues

**Symptom**: Different performance across browsers

**Causes:**
- Browser engine differences (V8 vs SpiderMonkey vs JavaScriptCore)
- Different Web Worker implementations
- Memory management strategies
- Cache policies

**Expected Variations:**
- Chrome: Fastest (V8 engine)
- Firefox: Slightly slower (~10-15%)
- Safari: Variable (memory management differs)

**Acceptable variance**: ±20% between browsers

## Best Practices

### Do:

- ✅ Test with real DataStream CSV files
- ✅ Test both cache hit and miss scenarios
- ✅ Record baseline results before changes
- ✅ Test across multiple browsers
- ✅ Monitor memory usage
- ✅ Export and save results
- ✅ Document any anomalies

### Don't:

- ❌ Test with only small files
- ❌ Skip cache validation
- ❌ Ignore memory warnings
- ❌ Test only in development mode
- ❌ Assume results without measurement
- ❌ Compare results across different machines

## Summary

### Quick Checklist

Before marking performance testing complete:

- [ ] Tested large file (387MB) processing
- [ ] Verified cache hit performance (<500ms)
- [ ] Confirmed multi-location improvement (8x)
- [ ] Checked memory usage (<500MB)
- [ ] Verified worker pooling active
- [ ] Tested in Chrome, Firefox, Safari
- [ ] Saved results to `docs/performance-results/`
- [ ] No regressions from previous version
- [ ] All performance targets met

### Performance Summary

Current ThermaFlow performance (as of v2.0.0):

- ✅ Single location (387MB): ~4.2s
- ✅ 10 locations (387MB): ~5s (8x faster with cache)
- ✅ Cache hit time: ~100ms (40x faster)
- ✅ Worker overhead: ~0ms (pooled)
- ✅ Memory usage: ~200-400MB (within 500MB limit)
- ✅ All targets met or exceeded

---

## Additional Resources

- [ARCHITECTURE.md](./ARCHITECTURE.md) - System design and algorithms
- [TESTING.md](./TESTING.md) - General testing guide
- [API.md](./API.md) - API documentation
- [PERFORMANCE.md](./PERFORMANCE.md) - Performance analysis
- Performance Page: http://localhost:5173/performance

## Support

For performance issues or questions:
1. Check this guide's troubleshooting section
2. Review [ARCHITECTURE.md](./ARCHITECTURE.md) for system details
3. Check browser console for errors
4. Run automated test suite: `npm test`
