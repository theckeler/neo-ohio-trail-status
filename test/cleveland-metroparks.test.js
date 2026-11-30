import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parse, scrape } from '../scrapers/cleveland-metroparks.js';

const fixture = (name) => readFile(new URL(`../fixtures/cleveland-metroparks/${name}`, import.meta.url), 'utf8');
const real = await fixture('sample.html');
const synthetic = await fixture('synthetic.html');
const byName = (html) => Object.fromEntries(parse(html).map((trail) => [trail.name, trail]));

test('parses every row of the real table', () => {
  assert.deepEqual(
    parse(real).map((trail) => [trail.name, trail.access]),
    [
      ['Bedford - Single Track', 'open'],
      ['Ohio & Erie Canal - Flow Trail', 'closed'],
      ['Ohio & Erie Canal - Primitive Loop & Canal Trail', 'open'],
      ['Ohio & Erie Canal - Pump Track', 'open'],
      ['Royalview - Red Loop', 'closed'],
      ['Royalview - Yellow Loop', 'closed'],
      ['West Creek - Mountain Bike Trails', 'closed'],
    ],
  );
});

test('keeps notes, ids and the source update time', () => {
  const trails = byName(real);
  const bedford = trails['Bedford - Single Track'];
  assert.equal(bedford.id, 'cleveland-metroparks/bedford-single-track');
  assert.match(bedford.notes, /^I hiked the Wight Oaks loop .* tomorrow\. Stay safe$/);
  assert.equal(bedford.sourceUpdatedAt, '2026-11-29T15:22:00.000Z');
  assert.equal(trails['West Creek - Mountain Bike Trails'].notes, '');
});

test('unrecognized status wording becomes unknown', () => {
  assert.equal(byName(synthetic)['Royalview - Red Loop'].access, 'unknown');
});

test('unreadable dates become null, never a guess', () => {
  assert.equal(byName(synthetic)['West Creek'].sourceUpdatedAt, null);
});

test('throws when the layout changes so the runner keeps old data', () => {
  assert.throws(() => parse('<html><body><p>Redesigned</p></body></html>'), /layout may have changed/);
});

test('scrape surfaces HTTP errors', async () => {
  await assert.rejects(scrape(async () => ({ ok: false, status: 403 })), /HTTP 403/);
});
