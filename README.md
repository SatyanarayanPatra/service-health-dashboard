# Service health dashboard

An operations view for the ID8NXT service-usage dataset. Filter to a service to update the totals and daily breakdown.

## Run

Requires Node.js 20 or newer. From this folder, run `npm start` and open http://localhost:3000. There are no dependencies to install. Run `npm test` for the data tests.

## Decisions

- Error rate is total errors divided by total requests, weighted by traffic.
- Peak p95 is the highest reported row-level p95. Aggregating precomputed percentiles cannot produce a true fleet-wide p95.
- Normalize service casing, drop exact duplicate observations, and keep rows with missing latency in request and error counts. Reject rows with invalid counts.
- Order services by error count so the largest contributors to failures surface first.

The dataset is the sample linked in the assessment dashboard. With more time, add a comparison with the previous week and flag large changes with a minimum traffic threshold.
