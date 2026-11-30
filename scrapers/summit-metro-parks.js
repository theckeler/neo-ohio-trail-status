// Hampton Hills mountain bike trails. The park's website sends riders to this
// Bluesky account for status, and the account says its latest post is the
// current status.
import { makeTrail } from './normalize.js';

const HANDLE = 'smpmountainbike.bsky.social';
const FEED = `https://public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed?actor=${HANDLE}&limit=20&filter=posts_no_replies`;

export const source = {
  key: 'summit-metro-parks',
  label: 'Summit Metro Parks',
  url: `https://bsky.app/profile/${HANDLE}`,
};

// Posts are free text, so only a plain statement at the start of a post counts.
const LEAD_IN = /^(?:update\b[:\s-]*)?(?:as of )?(?:\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?)?(?:\s*update\b)?[\s:–-]*(?:due to [^,.!]+, )?/i;
const SUBJECT = /(?:all )?(?:the )?(?:hampton hills )?(?:(?:mountain bike|mtb) )?(?:trails?|area)(?: at hampton hills)?/.source;
const VERB = /(?: are| is| remain| remains)?(?: again| now| still)?/.source;
// "open" must end its sentence, so "open to hikers only" does not count.
const OPEN = new RegExp(`^${SUBJECT}${VERB} (?:open|reopened)(?: for use)?(?: today)?\\s*(?:[.!]|$)`, 'i');
const CLOSED = new RegExp(`^${SUBJECT}${VERB} closed\\b`, 'i');

// Anything partial or timed needs a person to read it.
const PARTIAL = /\b(?:loops?|beginner|intermediate|advanced|sections?|except|partial(?:ly)?)\b/i;
const TIMED = /\b\d{1,2}(?::\d{2})?\s?[ap]\.?m\b|\b(?:next|until|by|around) \d|\d\s?(?:hrs?|hours?)\b|\btomorrow\b/i;

export function postAccess(text) {
  const value = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (PARTIAL.test(value) || TIMED.test(value)) return 'unknown';
  const statement = value.replace(LEAD_IN, '');
  if (CLOSED.test(statement)) return 'closed';
  if (OPEN.test(statement) && !/\bclos(?:ed?|ing|ure)\b/i.test(value)) return 'open';
  return 'unknown';
}

export function parse(body) {
  const { feed } = JSON.parse(body);
  if (!Array.isArray(feed)) throw new Error('No post feed found. The API response may have changed.');

  const latest = feed
    // "reason" marks a repost or pin, which is not a new status.
    .filter(({ post, reason }) => !reason && post?.author?.handle === HANDLE && post.record?.text)
    .map(({ post }) => ({ text: post.record.text, time: Date.parse(post.record.createdAt) }))
    .filter(({ time }) => !Number.isNaN(time))
    .sort((a, b) => b.time - a.time)[0];
  if (!latest) throw new Error('No status posts found.');

  return [
    makeTrail({
      system: source.key,
      name: 'Hampton Hills Mountain Bike Area',
      access: postAccess(latest.text),
      notes: latest.text.replace(/\s+/g, ' '),
      sourceUpdatedAt: new Date(latest.time).toISOString(),
      sourceUrl: source.url,
    }),
  ];
}

export async function scrape(fetchImpl = fetch) {
  const response = await fetchImpl(FEED, {
    headers: { 'User-Agent': 'neo-ohio-trail-status (+https://github.com/theckeler/neo-ohio-trail-status)' },
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return parse(await response.text());
}
