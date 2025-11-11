/**
 * Performance Benchmark Tests
 *
 * Tests actual processing performance with real DataStream files
 * to verify the <5 second target for large files.
 *
 * Run with: npm run test:performance
 */

// @ts-nocheck - Performance tests excluded from vitest config
import { describe, test } from 'vitest';
import { createCSVProcessorManager } from '$lib/utils';
import fs from 'fs';
import path from 'path';

describe('Performance Benchmarks', () => {
	test('should process 387MB file in <5 seconds', async () => {
		const filePath = path.join(process.cwd(), 'static/data/doi.org_10.25976_lk09-0b65.csv');

		// Check if file exists
		if (!fs.existsSync(filePath)) {
			console.warn('⚠️  387MB test file not found, skipping benchmark');
			return;
		}

		const fileBuffer = fs.readFileSync(filePath);
		const file = new File([fileBuffer], 'large-test.csv', { type: 'text/csv' });

		console.log(`\n📊 Benchmarking: ${(file.size / 1024 / 1024).toFixed(2)} MB file`);

		const workerManager = createCSVProcessorManager();

		const startTime = performance.now();

		const result = await workerManager.process(
			file,
			'Indian Bay D-IBS', // Use a location from the file
			(progress, bytes, total) => {
				if (progress % 20 === 0) {
					console.log(
						`  Progress: ${progress}% (${(bytes / 1024 / 1024).toFixed(2)}MB / ${(total / 1024 / 1024).toFixed(2)}MB)`
					);
				}
			}
		);

		const endTime = performance.now();
		const processingTime = endTime - startTime;

		workerManager.terminate();

		console.log(`\n✅ Results:`);
		console.log(`  File size: ${(file.size / 1024 / 1024).toFixed(2)} MB`);
		console.log(`  Processing time: ${(processingTime / 1000).toFixed(2)}s`);
		console.log(`  Records found: ${result.count}`);
		console.log(`  Average temp: ${result.average}°C`);
		console.log(`  Throughput: ${((file.size / 1024 / 1024) / (processingTime / 1000)).toFixed(2)} MB/s`);

		// Verify meets target
		expect(processingTime).toBeLessThan(5000); // 5 seconds
	}, 30000); // 30 second timeout

	test('should process 638KB file quickly', async () => {
		const filePath = path.join(process.cwd(), 'static/data/doi.org_10.25976_vahx-dq27.csv');

		if (!fs.existsSync(filePath)) {
			console.warn('⚠️  638KB test file not found, skipping benchmark');
			return;
		}

		const fileBuffer = fs.readFileSync(filePath);
		const file = new File([fileBuffer], 'small-test.csv', { type: 'text/csv' });

		console.log(`\n📊 Benchmarking: ${(file.size / 1024).toFixed(2)} KB file`);

		const workerManager = createCSVProcessorManager();
		const startTime = performance.now();

		const result = await workerManager.process(file, 'Indian Bay D-IBS');

		const endTime = performance.now();
		const processingTime = endTime - startTime;

		workerManager.terminate();

		console.log(`\n✅ Results:`);
		console.log(`  File size: ${(file.size / 1024).toFixed(2)} KB`);
		console.log(`  Processing time: ${processingTime.toFixed(0)}ms`);
		console.log(`  Records found: ${result.count}`);
		console.log(`  Average temp: ${result.average}°C`);

		// Should be very fast for small files
		expect(processingTime).toBeLessThan(2000); // 2 seconds
	}, 10000);

	test('should report accurate progress', async () => {
		const filePath = path.join(process.cwd(), 'static/data/doi.org_10.25976_vahx-dq27.csv');

		if (!fs.existsSync(filePath)) {
			return;
		}

		const fileBuffer = fs.readFileSync(filePath);
		const file = new File([fileBuffer], 'progress-test.csv', { type: 'text/csv' });

		const workerManager = createCSVProcessorManager();
		const progressUpdates: number[] = [];

		await workerManager.process(file, 'Indian Bay D-IBS', (progress) => {
			progressUpdates.push(progress);
		});

		workerManager.terminate();

		console.log(`\n📈 Progress updates received: ${progressUpdates.length}`);
		console.log(`  Updates: ${progressUpdates.join(', ')}`);

		// Should receive progress updates
		expect(progressUpdates.length).toBeGreaterThan(0);

		// Progress should increase
		expect(progressUpdates[progressUpdates.length - 1]).toBeGreaterThanOrEqual(
			progressUpdates[0]
		);
	});

	test('should handle multiple locations in large file', async () => {
		const filePath = path.join(process.cwd(), 'static/data/doi.org_10.25976_lk09-0b65.csv');

		if (!fs.existsSync(filePath)) {
			return;
		}

		const fileBuffer = fs.readFileSync(filePath);
		const file = new File([fileBuffer], 'multi-location-test.csv', { type: 'text/csv' });

		const workerManager = createCSVProcessorManager();

		console.log(`\n🔍 Testing different locations in same file:`);

		// Test location 1
		const startTime1 = performance.now();
		const result1 = await workerManager.process(file, 'Indian Bay D-IBS');
		const time1 = performance.now() - startTime1;

		console.log(
			`  Location 1: ${result1.count} records, ${result1.average}°C, ${(time1 / 1000).toFixed(2)}s`
		);

		// Test location 2 (if different location exists)
		const startTime2 = performance.now();
		const result2 = await workerManager.process(file, "Jim's Steady");
		const time2 = performance.now() - startTime2;

		console.log(
			`  Location 2: ${result2.count} records, ${result2.average}°C, ${(time2 / 1000).toFixed(2)}s`
		);

		workerManager.terminate();

		// Both should complete in reasonable time
		expect(time1).toBeLessThan(10000);
		expect(time2).toBeLessThan(10000);
	}, 30000);
});
