export function clean(input) {
  const seen = new Set();
  const rows = [];
  let duplicates = 0;
  let rejected = 0;
  for (const item of input) {
    const service = item.service?.trim().toLowerCase();
    const { date, region, requests, errors } = item;
    if (!service || !region || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !Number.isSafeInteger(requests) || !Number.isSafeInteger(errors) ||
        requests < 0 || errors < 0 || errors > requests) {
      rejected++;
      continue;
    }
    const p95 = Number.isFinite(item.p95_ms) && item.p95_ms >= 0 ? item.p95_ms : null;
    const key = JSON.stringify([date, service, region, requests, errors, p95, item.cost_usd]);
    if (seen.has(key)) {
      duplicates++;
      continue;
    }
    seen.add(key);
    rows.push({ date, service, region, requests, errors, p95 });
  }
  return { rows, duplicates, rejected, missingLatency: rows.filter(row => row.p95 === null).length };
}

export function summarize(rows) {
  let requests = 0;
  let errors = 0;
  let peakP95 = null;
  for (const row of rows) {
    requests += row.requests;
    errors += row.errors;
    if (row.p95 !== null) peakP95 = Math.max(peakP95 ?? 0, row.p95);
  }
  return { requests, errors, errorRate: requests ? errors / requests : null, peakP95 };
}
