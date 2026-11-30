// Exits with an error when a source needs attention, so GitHub reports the run
// as failed. Runs after publishing, so the data still goes out.
import { readFile } from 'node:fs/promises';
import { findAlerts } from './alerts.js';

const data = JSON.parse(await readFile(new URL('../data/status.json', import.meta.url), 'utf8'));
const alerts = findAlerts(data);
// "::error::" makes GitHub show the line on the run's summary page.
for (const alert of alerts) console.log(`::error::${alert.replace(/\s+/g, ' ')}`);
if (alerts.length > 0) process.exit(1);
