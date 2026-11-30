import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runSources } from '../scrapers/run.js';
import { findAlerts } from '../scrapers/alerts.js';
import { validateStatusFile } from '../scrapers/validate.js';
import { makeTrail } from '../scrapers/normalize.js';

const source = { key: 'demo', label: 'Demo', url: 'https://example.com' };
const trail = makeTrail({ system: 'demo', name: 'Loop', access: 'open', notes: '', sourceUpdatedAt: null, sourceUrl: source.url });
const working = [{ source, scrape: async () => [trail] }];
const broken = [{ source, scrape: async () => { throw new Error('HTTP 403'); } }];
const at = (hour) => `2026-11-30T${String(hour).padStart(2, '0')}:00:00.000Z`;

test('a failed source keeps its trails and counts each failure', async (t) => {
  t.mock.method(console, 'error', () => {});
  const good = await runSources(working, {}, at(0));
  const once = await runSources(broken, good, at(2));
  const twice = await runSources(broken, once, at(4));

  assert.deepEqual(twice.trails, [trail]);
  assert.equal(twice.sources.demo.lastSuccessAt, at(0));
  assert.deepEqual([good, once, twice].map((run) => run.sources.demo.failures), [0, 1, 2]);
  assert.deepEqual(validateStatusFile(twice), []);
});

test('alerts on the second failure only, and again after a recovery', async (t) => {
  t.mock.method(console, 'error', () => {});
  let data = {};
  const alerted = [];
  for (const scrapers of [broken, broken, broken, working, broken, broken]) {
    data = await runSources(scrapers, data, at(0));
    alerted.push(findAlerts(data).length);
  }
  assert.deepEqual(alerted, [0, 1, 0, 0, 0, 1]);
});

test('previous data without a counter starts from zero', async (t) => {
  t.mock.method(console, 'error', () => {});
  const old = { sources: { demo: { ok: true, lastSuccessAt: at(0) } }, trails: [trail] };
  assert.equal((await runSources(broken, old, at(2))).sources.demo.failures, 1);
});

test('rejects a failure count that is not a whole number', async () => {
  const data = await runSources(working, {}, at(0));
  data.sources.demo.failures = -1;
  assert.match(validateStatusFile(data).join('\n'), /failures must be a whole number/);
});
