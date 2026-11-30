// Runs every scraper and writes data/status.json.
// If a source fails, its last good trails are kept and the source is flagged,
// so one broken page never wipes the data.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import * as clevelandMetroparks from './cleveland-metroparks.js';
import { validateStatusFile } from './validate.js';

const SOURCES = [clevelandMetroparks];
const OUTPUT = new URL('../data/status.json', import.meta.url);

async function readPrevious() {
  try {
    return JSON.parse(await readFile(OUTPUT, 'utf8'));
  } catch {
    return { sources: {}, trails: [] };
  }
}

const previous = await readPrevious();
const now = new Date().toISOString();
const sources = {};
let trails = [];

for (const { source, scrape } of SOURCES) {
  try {
    const scraped = await scrape();
    trails.push(...scraped);
    sources[source.key] = { label: source.label, url: source.url, ok: true, checkedAt: now, lastSuccessAt: now, error: null };
  } catch (error) {
    console.error(`${source.key} failed: ${error.message}`);
    trails.push(...previous.trails.filter((trail) => trail.system === source.key));
    const before = previous.sources[source.key] ?? {};
    sources[source.key] = {
      label: source.label,
      url: source.url,
      ok: false,
      checkedAt: now,
      lastSuccessAt: before.lastSuccessAt ?? null,
      error: error.message,
    };
  }
}

const output = { generatedAt: now, sources, trails };
const problems = validateStatusFile(output);
if (problems.length > 0) {
  console.error(`Refusing to write invalid data:\n${problems.join('\n')}`);
  process.exit(1);
}

await mkdir(new URL('../data/', import.meta.url), { recursive: true });
await writeFile(OUTPUT, JSON.stringify(output, null, 2) + '\n');
console.log(`Wrote ${trails.length} trails from ${SOURCES.length} source(s).`);
