import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parse, postAccess, scrape } from '../scrapers/summit-metro-parks.js';
import { validateTrails } from '../scrapers/validate.js';

const real = await readFile(new URL('../fixtures/summit-metro-parks/sample.json', import.meta.url), 'utf8');
const handle = 'smpmountainbike.bsky.social';
const post = (text, createdAt, extra = {}) => ({ post: { author: { handle }, record: { text, createdAt } }, ...extra });
const feed = (...posts) => JSON.stringify({ feed: posts });

test('the latest real post is the current status', () => {
  const trails = parse(real);
  assert.deepEqual(validateTrails(trails), []);
  assert.equal(trails.length, 1);
  assert.equal(trails[0].access, 'closed');
  assert.equal(trails[0].notes, '11/30/26 the trails are closed due to rain.');
  assert.match(trails[0].sourceUpdatedAt, /^2026-11-30T12:44/);
});

// Wording taken from real posts.
test('reads plain statements', () => {
  for (const text of [
    'The trails are open. Be safe and enjoy the ride!',
    '10/19/26 Trails are open',
    'Mountain bike trails are open!!!! The trails look amazing.',
    'Update: 6/16/2026\n\nAll trails are OPEN!',
    'The Mountain Bike trails at Hampton Hills is again open for use.',
    '11/18/25 The trails are reopened.',
  ]) assert.equal(postAccess(text), 'open', text);

  for (const text of [
    '10/2/26 Due to the rain, the trails are closed.',
    'The Mountain\nbike trail is closed  due to rain and wet conditions.',
    '8/15/26 the trails remain closed.',
    'As of 5/16/26 the trails are closed due to rain and poor conditions.',
    '6/14/2026 : Trails closed due to weather',
    'Mountain Bike area is closed due to the storms!',
  ]) assert.equal(postAccess(text), 'closed', text);
});

test('partial, timed, future and unclear posts are unknown', () => {
  for (const text of [
    'Loops A through D are open. All intermediate trails remain closed.',
    '10/7 loops A thru D will be closed for the next 1-2 hrs. They will reopen by 5:30pm.',
    '11/20/25: The trails are closed again for maintenance. We anticipate reopening them around 3pm.',
    'The trails are open today. They’ll be closed tomorrow for a trail race.',
    'The mountain bike trail will be closed again due to the rain.',
    'We have crews working to get the trails open as soon as the weather permits.',
    'Trails are open to hikers only.',
    'Trails are not open.',
    'The trails are open. The lower area is closed.',
    'Join us for a trail race this weekend!',
    '',
  ]) assert.equal(postAccess(text), 'unknown', text);
});

test('an unclear latest post does not fall back to an older status', () => {
  const [trail] = parse(feed(post('Trails are open', '2026-01-01T10:00:00Z'), post('Crews are out today.', '2026-01-02T10:00:00Z')));
  assert.equal(trail.access, 'unknown');
  assert.equal(trail.notes, 'Crews are out today.');
});

test('ignores reposts and other accounts', () => {
  const other = post('Trails are closed', '2026-01-03T10:00:00Z');
  other.post.author.handle = 'someone.bsky.social';
  const [trail] = parse(
    feed(post('Trails are closed', '2026-01-02T10:00:00Z', { reason: { $type: 'repost' } }), other, post('Trails are open', '2026-01-01T10:00:00Z')),
  );
  assert.equal(trail.access, 'open');
});

test('throws when there is nothing to read so the runner keeps old data', async () => {
  assert.throws(() => parse('{"feed":[]}'), /No status posts/);
  assert.throws(() => parse('{"error":"x"}'), /response may have changed/);
  await assert.rejects(scrape(async () => ({ ok: false, status: 429 })), /HTTP 429/);
});
