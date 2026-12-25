import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { clean, summarize } from './data.js';

test('normalizes labels, removes exact duplicates and preserves missing latency', async () => {
  const raw = JSON.parse(await readFile(new URL('./service-usage.json', import.meta.url), 'utf8'));
  const result = clean(raw);
  assert.equal(new Set(result.rows.map(row => row.service)).size, 8);
  assert.equal(result.duplicates, 1);
  assert.equal(result.missingLatency, 2);
  assert.equal(result.rows.length + result.rejected + result.duplicates, raw.length);
});

test('weights error rate by requests and uses the maximum reported p95', () => {
  assert.deepEqual(summarize([
    { requests: 90, errors: 9, p95: null },
    { requests: 10, errors: 5, p95: 80 },
  ]), { requests: 100, errors: 14, errorRate: 0.14, peakP95: 80 });
  assert.equal(summarize([]).errorRate, null);
  assert.equal(summarize([]).peakP95, null);
});
