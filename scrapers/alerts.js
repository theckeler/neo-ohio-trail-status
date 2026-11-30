// One failure is often a blip. From the second in a row, every run alerts until
// the source works again, so a broken source never looks healthy.
export const ALERT_AFTER = 2;

export function findAlerts(data) {
  return Object.entries(data?.sources ?? {})
    .filter(([, source]) => source.failures >= ALERT_AFTER)
    .map(([key, source]) => `${key} failed ${source.failures} times in a row: ${source.error}`);
}
