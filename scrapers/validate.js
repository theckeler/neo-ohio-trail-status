import { ACCESS } from './normalize.js';

// Returns a list of problems. An empty list means the trails are valid.
export function validateTrails(trails) {
  const problems = [];
  const seen = new Set();

  if (!Array.isArray(trails)) return ['trails is not an array'];

  trails.forEach((trail, index) => {
    const where = `trail ${index} (${trail?.id ?? 'no id'})`;
    for (const field of ['id', 'system', 'name', 'sourceUrl']) {
      if (typeof trail?.[field] !== 'string' || trail[field] === '') problems.push(`${where}: missing ${field}`);
    }
    if (!ACCESS.includes(trail?.access)) problems.push(`${where}: access "${trail?.access}" is not one of ${ACCESS.join(', ')}`);
    if (typeof trail?.notes !== 'string') problems.push(`${where}: notes must be a string`);
    const updated = trail?.sourceUpdatedAt;
    if (updated !== null && (typeof updated !== 'string' || Number.isNaN(Date.parse(updated)))) {
      problems.push(`${where}: sourceUpdatedAt must be an ISO date or null`);
    }
    if (typeof trail?.sourceUrl === 'string' && !/^https?:\/\//.test(trail.sourceUrl)) problems.push(`${where}: sourceUrl is not a URL`);
    if (typeof trail?.id === 'string' && !trail.id.startsWith(`${trail.system}/`)) problems.push(`${where}: id must start with "${trail?.system}/"`);
    if (seen.has(trail?.id)) problems.push(`${where}: duplicate id`);
    seen.add(trail?.id);
  });

  return problems;
}

export function validateStatusFile(data) {
  const problems = validateTrails(data?.trails);
  if (typeof data?.generatedAt !== 'string' || Number.isNaN(Date.parse(data.generatedAt))) problems.push('generatedAt must be an ISO date');
  for (const [key, source] of Object.entries(data?.sources ?? {})) {
    if (typeof source.ok !== 'boolean') problems.push(`source ${key}: ok must be a boolean`);
    if (typeof source.checkedAt !== 'string') problems.push(`source ${key}: missing checkedAt`);
    // Optional, because files published before the counter existed do not have it.
    if (source.failures !== undefined && !(Number.isInteger(source.failures) && source.failures >= 0)) {
      problems.push(`source ${key}: failures must be a whole number`);
    }
  }
  for (const trail of data?.trails ?? []) {
    if (!data?.sources?.[trail.system]) problems.push(`trail ${trail.id}: system "${trail.system}" has no entry in sources`);
  }
  return problems;
}
