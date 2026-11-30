import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateTrails, validateStatusFile } from '../scrapers/validate.js';
import { parse } from '../scrapers/cleveland-metroparks.js';
import { makeTrail } from '../scrapers/normalize.js';

const goodTrail = () =>
  makeTrail({ system: 'demo', name: 'Loop', access: 'open', notes: '', sourceUpdatedAt: null, sourceUrl: 'https://example.com' });

test('every scraper fixture produces valid trails', async () => {
  const html = await readFile(new URL('../fixtures/cleveland-metroparks/sample.html', import.meta.url), 'utf8');
  assert.deepEqual(validateTrails(parse(html)), []);
});

test('a good trail passes', () => {
  assert.deepEqual(validateTrails([goodTrail()]), []);
});

test('rejects an access value outside the fixed set', () => {
  const problems = validateTrails([{ ...goodTrail(), access: 'muddy' }]);
  assert.match(problems.join('\n'), /access "muddy"/);
});

test('rejects duplicate ids, bad dates and missing fields', () => {
  const problems = validateTrails([goodTrail(), goodTrail(), { ...goodTrail(), id: 'demo/x', sourceUpdatedAt: 'later', sourceUrl: '' }]);
  const text = problems.join('\n');
  assert.match(text, /duplicate id/);
  assert.match(text, /sourceUpdatedAt/);
  assert.match(text, /missing sourceUrl/);
});

test('rejects an id that does not start with its system', () => {
  assert.match(validateTrails([{ ...goodTrail(), id: 'other/loop' }]).join('\n'), /id must start with/);
});

test('status file needs a source entry for every trail', () => {
  const data = { generatedAt: new Date().toISOString(), sources: {}, trails: [goodTrail()] };
  assert.match(validateStatusFile(data).join('\n'), /no entry in sources/);
});

test('the committed data/status.json, if present, is valid', async () => {
  let text;
  try {
    text = await readFile(new URL('../data/status.json', import.meta.url), 'utf8');
  } catch {
    return; // not generated yet
  }
  assert.deepEqual(validateStatusFile(JSON.parse(text)), []);
});
