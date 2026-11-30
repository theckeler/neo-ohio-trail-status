// Alert once per outage, on the second failure in a row. One failure is often a
// blip, and alerting on every later run would send an email every 2 hours.
export const ALERT_AFTER = 2;

export function findAlerts(data) {
  return Object.entries(data?.sources ?? {})
    .filter(([, source]) => source.failures === ALERT_AFTER)
    .map(([key, source]) => `${key} failed ${ALERT_AFTER} times in a row: ${source.error}`);
}
