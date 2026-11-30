import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parse, scrape } from '../scrapers/cleveland-metroparks.js';

const html = await readFile(new URL('../fixtures/cleveland-metroparks/sample.html', import.meta.url), 'utf8');

test('parses every row of the table', () => {
  assert.equal(parse(html).length, 4);
});

test('maps status words to the fixed vocabulary', () => {
  const byName = Object.fromEntries(parse(html).map((trail) => [trail.name, trail]));
  assert.equal(byName['Bedford - Single Track'].access, 'open');
  assert.equal(byName['Parallel Universe II'].access, 'closed');
  assert.equal(byName['Royalview - Red Loop'].access, 'unknown');
});

test('keeps notes and ids', () => {
  const [first] = parse(html);
  assert.equal(first.notes, 'Wonderful conditions');
  assert.equal(first.id, 'cleveland-metroparks/bedford-single-track');
});

test('unreadable dates become null, never a guess', () => {
  const west = parse(html).find((trail) => trail.name === 'West Creek');
  assert.equal(west.sourceUpdatedAt, null);
});

test('throws when the layout changes so the runner keeps old data', () => {
  assert.throws(() => parse('<html><body><p>Redesigned</p></body></html>'), /layout may have changed/);
});

test('scrape surfaces HTTP errors', async () => {
  await assert.rejects(scrape(async () => ({ ok: false, status: 403 })), /HTTP 403/);
});
