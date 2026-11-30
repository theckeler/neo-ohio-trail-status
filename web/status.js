// Display rules for the status page. No browser APIs, so Node can test them.
const HOUR = 3_600_000;
export const CHECK_STALE_AFTER = 6 * HOUR; // our last successful check
export const PARK_STALE_AFTER = 3 * 24 * HOUR; // the park's own update

export function timeAgo(iso, now) {
  const minutes = Math.max(0, Math.floor((now - Date.parse(iso)) / 60_000));
  if (minutes < 1) return 'just now';
  const [amount, unit] =
    minutes < 60 ? [minutes, 'minute'] : minutes < 1440 ? [Math.floor(minutes / 60), 'hour'] : [Math.floor(minutes / 1440), 'day'];
  return `${amount} ${unit}${amount === 1 ? '' : 's'} ago`;
}

// Whether a trail's badge is stale, and the lines that explain its age.
export function describeTrail(trail, source, now) {
  const lastSuccess = source?.lastSuccessAt;
  // A missing or unreadable check time counts as stale.
  const checkStale = !(now - Date.parse(lastSuccess) <= CHECK_STALE_AFTER);
  const parkStale = Boolean(trail.sourceUpdatedAt) && now - Date.parse(trail.sourceUpdatedAt) > PARK_STALE_AFTER;

  const lines = [];
  if (checkStale) lines.push(lastSuccess ? `Not updating. Last checked ${timeAgo(lastSuccess, now)}.` : 'Not updating.');
  else if (source.ok === false) lines.push(`Latest check failed. Last checked ${timeAgo(lastSuccess, now)}.`);
  lines.push(trail.sourceUpdatedAt ? `Park updated ${timeAgo(trail.sourceUpdatedAt, now)}.` : 'Park update time unknown.');

  return { stale: checkStale || parkStale, lines };
}

// The order trails appear in within one park system.
export function sortTrails(trails) {
  // TODO(human): choose the order riders see. For now, the park's own order.
  return [...trails];
}
