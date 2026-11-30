import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeAccess, parseSourceDate, slugify } from '../scrapers/normalize.js';

test('normalizeAccess', () => {
  assert.equal(normalizeAccess('Open'), 'open');
  assert.equal(normalizeAccess(' CLOSED '), 'closed');
  assert.equal(normalizeAccess('Closed for the season'), 'closed');
  assert.equal(normalizeAccess('Use caution'), 'unknown');
  assert.equal(normalizeAccess(''), 'unknown');
  assert.equal(normalizeAccess(undefined), 'unknown');
});

test('normalizeAccess never guesses from a word inside other wording', () => {
  for (const text of ['Not open', 'Open soon?', 'Reopening: not yet open', 'Open, close to dry', 'Open with caution', 'Trail will be closed tomorrow', 'Close to opening']) {
    assert.equal(normalizeAccess(text), 'unknown', text);
  }
});

test('parseSourceDate reads Eastern time in winter and summer', () => {
  assert.equal(parseSourceDate('11/29/2026 10:22 AM'), '2026-11-29T15:22:00.000Z');
  assert.equal(parseSourceDate('06/05/2026 09:30 PM'), '2026-06-06T01:30:00.000Z');
  assert.equal(parseSourceDate('01/01/2026 12:05 AM'), '2026-01-01T05:05:00.000Z');
});

test('parseSourceDate returns null for anything it cannot read exactly', () => {
  for (const text of ['soon', '', undefined, 'June 5, 2026', '02/30/2026 09:00 AM', '13/01/2026 09:00 AM', '11/29/2026 13:00 PM', '03/08/2026 02:30 AM']) {
    assert.equal(parseSourceDate(text), null, String(text));
  }
});

test('slugify', () => {
  assert.equal(slugify('Bedford - Single Track'), 'bedford-single-track');
});
