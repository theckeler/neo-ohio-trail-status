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

test('parseSourceDate', () => {
  assert.equal(parseSourceDate('June 5, 2026').slice(0, 4), '2026');
  assert.equal(parseSourceDate('soon'), null);
  assert.equal(parseSourceDate(''), null);
});

test('slugify', () => {
  assert.equal(slugify('Bedford - Single Track'), 'bedford-single-track');
});
