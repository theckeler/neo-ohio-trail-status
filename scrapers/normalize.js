// Shared rules for turning a source's wording into our fixed vocabulary.
// Anything we do not recognise becomes "unknown". We never guess.

export const ACCESS = ['open', 'closed', 'unknown'];

const ACCESS_WORDS = [
  [/\bclosed?\b/i, 'closed'],
  [/\bopen\b/i, 'open'],
];

export function normalizeAccess(text) {
  const value = String(text ?? '').trim();
  for (const [pattern, access] of ACCESS_WORDS) {
    if (pattern.test(value)) return access;
  }
  return 'unknown';
}

// Returns an ISO string, or null when the source's date cannot be read.
export function parseSourceDate(text) {
  const value = String(text ?? '').trim();
  if (!value) return null;
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : new Date(time).toISOString();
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
