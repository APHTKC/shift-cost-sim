import { writeFile } from 'node:fs/promises';
import { setTimeout } from 'node:timers/promises';

async function fetchQuotes() {
  const response = await fetch('https://api.frankfurter.dev/v2/rates?base=TWD&quotes=USD,JPY', {
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error('Frankfurter HTTP ' + response.status);
  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error('Invalid exchange rate response');
  const quotes = {};
  for (const currency of ['USD', 'JPY']) {
    const row = rows.find(value => value.base === 'TWD' && value.quote === currency);
    const timestamp = Date.parse(row?.date);
    if (!Number.isFinite(row?.rate) || row.rate <= 0 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(row?.date) || !Number.isFinite(timestamp) ||
        timestamp > Date.now() + 86400000 || timestamp < Date.now() - 7 * 86400000) {
      throw new Error(currency + ' reference rate unavailable or stale');
    }
    quotes[currency] = { rate: row.rate, quotedAt: new Date(timestamp).toISOString(), date: row.date };
  }
  return { source: 'Frankfurter', base: 'TWD', quotes };
}

let report;
for (let attempt = 1; attempt <= 3; attempt++) {
  try {
    report = await fetchQuotes();
    break;
  } catch (error) {
    if (attempt === 3) throw error;
    console.warn('Rate request failed, retrying: ' + error.message);
    await setTimeout(attempt * 2000);
  }
}
await writeFile(process.argv[2] ?? 'exchange-rates.json', JSON.stringify(report, null, 2) + '\n');
