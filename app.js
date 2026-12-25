const element = id => document.getElementById(id);
const filter = element('service');
const formatNumber = new Intl.NumberFormat('en-IN');
const formatRate = new Intl.NumberFormat('en-IN', { style: 'percent', maximumFractionDigits: 2 });
const rate = value => value === null ? '—' : formatRate.format(value);
let pending;

function renderRows(target, rows) {
  element(target).replaceChildren(...rows.map(cells => {
    const row = document.createElement('tr');
    cells.forEach((value, index) => {
      const cell = document.createElement(index === 0 ? 'th' : 'td');
      if (index === 0) cell.scope = 'row';
      cell.textContent = value;
      row.append(cell);
    });
    return row;
  }));
}

async function load() {
  pending?.abort();
  const controller = new AbortController();
  pending = controller;
  element('status').textContent = 'Loading service data…';
  try {
    const query = new URLSearchParams(filter.value ? { service: filter.value } : {});
    const response = await fetch('/api/usage?' + query, { signal: controller.signal });
    if (!response.ok) throw new Error('Request failed');
    const { services, daily, byService, totals, quality } = await response.json();
    if (controller.signal.aborted) return;
    if (filter.options.length === 1) {
      for (const service of services) filter.add(new Option(service, service));
    }
    element('period').textContent = daily.length ? daily[0].date + ' to ' + daily.at(-1).date : 'No data';
    element('requests').textContent = formatNumber.format(totals.requests);
    element('rate').textContent = rate(totals.errorRate);
    element('errors').textContent = formatNumber.format(totals.errors) + ' failed requests';
    element('latency').textContent = totals.peakP95 === null ? '—' : totals.peakP95 + ' ms';
    renderRows('services', byService.map(row => [row.service, formatNumber.format(row.errors), rate(row.errorRate)]));
    renderRows('daily', daily.slice().reverse().map(row => [row.date, rate(row.errorRate)]));
    element('quality').textContent = 'Data quality: ' + quality.duplicates + ' duplicate rows removed, '
      + quality.rejected + ' invalid rows excluded, and ' + quality.missingLatency + ' rows without latency in this view.';
    element('status').textContent = '';
  } catch (error) {
    if (error.name !== 'AbortError') element('status').textContent = 'Unable to load data. Refresh the page to retry.';
  }
}

filter.addEventListener('change', load);
load();
