// Shared rules for turning a source's wording into our fixed vocabulary.
// Anything we do not recognise becomes "unknown". We never guess.

export const ACCESS = ['open', 'closed', 'unknown'];

// A wrong "open" can send a rider onto a closed trail, so "open" must be the
// whole status. Extra words after "closed" only explain it.
const ACCESS_WORDS = [
  [/^open[.!]?$/i, 'open'],
  [/^closed\b/i, 'closed'],
];

export function normalizeAccess(text) {
  const value = String(text ?? '').trim();
  for (const [pattern, access] of ACCESS_WORDS) {
    if (pattern.test(value)) return access;
  }
  return 'unknown';
}

// Northeast Ohio sources print local times with no zone, for example
// "11/29/2026 10:22 AM". Read them as Eastern time so the result is the same on
// a laptop and on a UTC runner.
const SOURCE_DATE = /^(\d{1,2})\/(\d{1,2})\/(\d{4}) (\d{1,2}):(\d{2}) ([AP])M$/i;

const easternClock = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  hourCycle: 'h23',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
});

function easternWallTime(time) {
  const part = Object.fromEntries(easternClock.formatToParts(time).map(({ type, value }) => [type, Number(value)]));
  return Date.UTC(part.year, part.month - 1, part.day, part.hour, part.minute);
}

// Returns an ISO string, or null when the source's date cannot be read.
export function parseSourceDate(text) {
  const match = SOURCE_DATE.exec(String(text ?? '').replace(/\s+/g, ' ').trim());
  if (!match) return null;
  const [month, day, year, hour, minute] = match.slice(1, 6).map(Number);
  if (hour < 1 || hour > 12 || minute > 59) return null;
  const hour24 = (hour % 12) + (match[6].toUpperCase() === 'P' ? 12 : 0);
  const wall = Date.UTC(year, month - 1, day, hour24, minute);
  // Date.UTC rolls 02/30 over into March. Reject instead of accepting that.
  if (new Date(wall).getUTCMonth() !== month - 1) return null;

  // Eastern is UTC-4 (daylight) or UTC-5 (standard). Keep the one that reads back.
  for (const offsetHours of [4, 5]) {
    const time = wall + offsetHours * 3_600_000;
    if (easternWallTime(time) === wall) return new Date(time).toISOString();
  }
  return null; // the hour skipped when clocks spring forward
}

export function slugify(text) {
  return String(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// Every scraper returns an array of these.
export function makeTrail({ system, name, access, notes, sourceUpdatedAt, sourceUrl }) {
  return {
    id: `${system}/${slugify(name)}`,
    system,
    name: String(name).trim(),
    access,
    notes: String(notes ?? '').trim(),
    sourceUpdatedAt: sourceUpdatedAt ?? null,
    sourceUrl,
  };
}
