import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { clean, summarize } from './data.js';

const data = clean(JSON.parse(await readFile(new URL('./service-usage.json', import.meta.url), 'utf8')));
const services = [...new Set(data.rows.map(row => row.service))].sort();
const assets = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/style.css', ['style.css', 'text/css; charset=utf-8']],
]);

createServer(async (request, response) => {
  const url = new URL(request.url, 'http://localhost');
  const send = (status, type, body) => {
    response.writeHead(status, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff' });
    response.end(body);
  };
  const json = (status, value) => send(status, 'application/json; charset=utf-8', JSON.stringify(value));
  if (request.method !== 'GET') return json(405, { error: 'Use GET.' });
  if (url.pathname === '/api/usage') {
    const service = url.searchParams.get('service');
    if (service && !services.includes(service)) return json(400, { error: 'Unknown service.' });
    const rows = data.rows.filter(row => !service || row.service === service);
    const daily = [...new Set(rows.map(row => row.date))].sort().map(date => ({
      date, ...summarize(rows.filter(row => row.date === date)),
    }));
    const byService = services.filter(name => !service || name === service).map(name => ({
      service: name, ...summarize(rows.filter(row => row.service === name)),
    })).sort((a, b) => b.errors - a.errors);
    return json(200, { services, daily, byService, totals: summarize(rows),
      quality: { duplicates: data.duplicates, rejected: data.rejected,
        missingLatency: rows.filter(row => row.p95 === null).length } });
  }
  if (!assets.has(url.pathname)) return json(404, { error: 'Not found.' });
  const [file, type] = assets.get(url.pathname);
  try {
    send(200, type, await readFile(new URL(file, import.meta.url)));
  } catch {
    json(500, { error: 'Unable to load the page.' });
  }
}).listen(Number(process.env.PORT || 3000), '127.0.0.1', () => {
  console.log('Service health dashboard is ready.');
});
