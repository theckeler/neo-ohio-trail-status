# Contributing

Thanks for helping. The most useful contribution is a scraper for a park or
trail group that is not covered yet. This is a best-effort volunteer project.

## Add a scraper

1. Copy `scrapers/cleveland-metroparks.js` to `scrapers/<system>.js`.
2. Export `source` (`key`, `label`, `url`), `parse(html)` and `scrape()`.
3. Use `makeTrail` and `normalizeAccess` from `scrapers/normalize.js`.
   Do not invent new access values.
4. `parse` must throw if it finds no trails, so a layout change keeps the old data.
5. Save a real HTML snapshot in `fixtures/<system>/` and add a test in `test/`.
   Tests must not use the network.
6. Register it in the `SOURCES` list in `scrapers/index.js`.

## Be a good guest

- Check the site's terms and robots rules before adding a scraper.
- Keep requests to one page per run if you can. No loops over many pages.
- Never add logins, API keys or anything private to the repo.

## Pull requests

Keep them small (one scraper per PR). Run `npm test` first. A maintainer reviews
every scraper before it runs on the schedule.
