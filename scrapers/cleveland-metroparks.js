import * as cheerio from 'cheerio';
import { makeTrail, normalizeAccess, parseSourceDate } from './normalize.js';

export const source = {
  key: 'cleveland-metroparks',
  label: 'Cleveland Metroparks',
  url: 'https://www.clevelandmetroparks.com/parks/visit/activities/mountain-biking/trail-status',
};

// The page publishes a table with the columns: Trail | Status | Notes | Updated.
// Columns are matched by header text so a reordered table still parses.
export function parse(html) {
  const $ = cheerio.load(html);
  const trails = [];

  $('table').each((_, table) => {
    const headers = $(table)
      .find('tr')
      .first()
      .find('th, td')
      .map((__, cell) => $(cell).text().trim().toLowerCase())
      .get();
    const column = (name) => headers.indexOf(name);
    if (column('trail') === -1 || column('status') === -1) return;

    $(table)
      .find('tr')
      .slice(1)
      .each((__, row) => {
        const cells = $(row).find('td').map((___, cell) => $(cell).text().replace(/\s+/g, ' ').trim()).get();
        const name = cells[column('trail')];
        if (!name) return;
        trails.push(
          makeTrail({
            system: source.key,
            name,
            access: normalizeAccess(cells[column('status')]),
            notes: column('notes') === -1 ? '' : cells[column('notes')],
            sourceUpdatedAt: column('updated') === -1 ? null : parseSourceDate(cells[column('updated')]),
            sourceUrl: source.url,
          }),
        );
      });
  });

  if (trails.length === 0) throw new Error('No trail rows found. The page layout may have changed.');
  return trails;
}

export async function scrape(fetchImpl = fetch) {
  const response = await fetchImpl(source.url, {
    headers: { 'User-Agent': 'neo-ohio-trail-status (+https://github.com/theckeler/neo-ohio-trail-status)' },
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return parse(await response.text());
}
