// Runs every scraper and writes data/status.json.
// If a source fails, its last good trails are kept and the source is flagged,
// so one broken page never wipes the data.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import * as clevelandMetroparks from './cleveland-metroparks.js';
import * as summitMetroParks from './summit-metro-parks.js';
import { runSources } from './run.js';
import { validateStatusFile } from './validate.js';

const SOURCES = [clevelandMetroparks, summitMetroParks];
const OUTPUT = new URL('../data/status.json', import.meta.url);

async function readPrevious() {
  try {
    return JSON.parse(await readFile(OUTPUT, 'utf8'));
  } catch {
    return { sources: {}, trails: [] };
  }
}

const output = await runSources(SOURCES, await readPrevious(), new Date().toISOString());
const problems = validateStatusFile(output);
if (problems.length > 0) {
  console.error(`Refusing to write invalid data:\n${problems.join('\n')}`);
  process.exit(1);
}

await mkdir(new URL('../data/', import.meta.url), { recursive: true });
await writeFile(OUTPUT, JSON.stringify(output, null, 2) + '\n');
console.log(`Wrote ${output.trails.length} trails from ${SOURCES.length} source(s).`);
