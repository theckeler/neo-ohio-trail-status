import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describeTrail, timeAgo } from '../web/status.js';

const now = Date.parse('2026-11-30T12:00:00.000Z');
const ago = (hours) => new Date(now - hours * 3_600_000).toISOString();
const describe = ({ checked = 1, updated = 1, ok = true }) =>
  describeTrail({ sourceUpdatedAt: updated === null ? null : ago(updated) }, { ok, lastSuccessAt: checked === null ? null : ago(checked) }, now);

test('timeAgo uses the largest whole unit', () => {
  assert.deepEqual(
    [0, 1 / 60, 40 / 60, 1, 23.9, 24, 120].map((hours) => timeAgo(ago(hours), now)),
    ['just now', '1 minute ago', '40 minutes ago', '1 hour ago', '23 hours ago', '1 day ago', '5 days ago'],
  );
});

test('a recent check and park update are fresh', () => {
  assert.deepEqual(describe({ checked: 1, updated: 21 }), { stale: false, lines: ['Park updated 21 hours ago.'] });
});

test('a check older than 6 hours is stale', () => {
  assert.equal(describe({ checked: 6 }).stale, false);
  const result = describe({ checked: 7, ok: false });
  assert.equal(result.stale, true);
  assert.equal(result.lines[0], 'Not updating. Last checked 7 hours ago.');
});

test('a park update older than 3 days is stale', () => {
  assert.equal(describe({ updated: 72 }).stale, false);
  assert.deepEqual(describe({ updated: 120 }), { stale: true, lines: ['Park updated 5 days ago.'] });
});

test('a recent failed check is mentioned but not yet stale', () => {
  const result = describe({ checked: 4, ok: false });
  assert.equal(result.stale, false);
  assert.equal(result.lines[0], 'Latest check failed. Last checked 4 hours ago.');
});

test('missing times are never shown as fresh or guessed', () => {
  assert.equal(describe({ checked: null }).stale, true);
  assert.equal(describeTrail({ sourceUpdatedAt: null }, undefined, now).stale, true);
  assert.deepEqual(describe({ updated: null }).lines, ['Park update time unknown.']);
});
