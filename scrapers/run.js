// Runs the scrapers and counts how many times in a row each source has failed.
// A failed source keeps its last good trails.
export async function runSources(scrapers, previous, now) {
  const sources = {};
  const trails = [];

  for (const { source, scrape } of scrapers) {
    const { key, label, url } = source;
    try {
      trails.push(...(await scrape()));
      sources[key] = { label, url, ok: true, checkedAt: now, lastSuccessAt: now, failures: 0, error: null };
    } catch (error) {
      console.error(`${key} failed: ${error.message}`);
      trails.push(...(previous?.trails ?? []).filter((trail) => trail.system === key));
      const before = previous?.sources?.[key];
      sources[key] = {
        label,
        url,
        ok: false,
        checkedAt: now,
        lastSuccessAt: before?.lastSuccessAt ?? null,
        failures: (before?.failures ?? 0) + 1,
        error: error.message,
      };
    }
  }

  return { generatedAt: now, sources, trails };
}
