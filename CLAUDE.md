# CLAUDE.md: Northeast Ohio trail status

Instructions and context for Claude (and humans) picking this project up in a new session.

## What this is
One place to see mountain bike trail conditions across Northeast Ohio. There are no public APIs for most sources, so scrapers read each park's public status page and publish one normalized `status.json`. Public repo, MIT, open to contributors. Owner: Todd (theckeler).

## Phases
- **Phase 1 (now): scraping.** Get this solid first.
- **Phase 2 (later): rider reports.** Signed-in riders submit fixed choices only, with a server-set timestamp. Schema sketch is in `README.md`. Do not start it until Todd says phase 1 is solid.

## Decisions so far
- Scrape every **2 hours** (`17 */2 * * *`, GitHub cron can start late). Show "checked X ago", not an exact countdown.
- Scraped data publishes to a **`data` branch** so `main` stays clean.
- `access` is only `open`, `closed` or `unknown`. Unrecognized wording becomes `unknown`. Never guess.
- A failing source keeps its last good trails and is flagged `ok: false`. One broken page never wipes data.
- Colors (Tailwind v4 tokens in `web/styles.css`): green = **Go ride**, red = **Closed**, amber = **Check first** (unknown) and **Go ride, but wet** (open with caution). Never color alone: each has a label and an icon (check, X, ?, drop). Stale data keeps its colors but gets a dashed border and a note like "Not updating. Last checked 3 days ago."
- Phase 2 trust rules still to decide: whether one rider "closed" report changes the display, and rider reports fading after 48 hours (proposed).
- Phase 2 stack proposed: Supabase (Postgres, magic-link login, row-level security), one report per user per trail per 30 minutes.

## Layout
- `scrapers/` one module per source (`source`, `parse(html)`, `scrape()`), `normalize.js` shared rules, `validate.js` data shape checks, `index.js` runner.
- `fixtures/<system>/` saved HTML for offline tests. Tests never use the network.
- `test/` Node's built-in test runner (`npm test`).
- `web/` Tailwind v4 styles and `preview.html` badge preview (`npm run css`, output in gitignored `web/dist/`).
- `.github/workflows/` `test.yml` on PRs, `scrape.yml` on the 2-hour schedule.

## Known gaps, in priority order
1. `fixtures/cleveland-metroparks/sample.html` is a **hand-made stand-in**, not a real snapshot. The sandbox could not reach the site. Save the real table HTML over it and rerun `npm test`.
2. `scrape.yml` has **never run on GitHub**. The `data` branch publish step is the riskiest part. Run it manually once.
3. Unknown whether Cleveland Metroparks blocks GitHub runner IPs.
4. No alert yet when a source fails twice in a row.
5. Stale thresholds undecided (suggest about 6 hours for the check, separate limit for the source's own update date).
6. The repo had no base branch at first. Work is on `claude/great-knuth-my8e8d`. Todd must make `main` before a PR can be opened.
7. Next scrapers: CAMBA / Trailforks, Summit Metro Parks, Cuyahoga Valley NP East Rim. Trailforks API needs approval and is unlikely for a personal project.

## Ground rules
- Only republish what the source's public page already shows. Always link back and show the source's own update time.
- Be polite: clear User-Agent, one page per source per run, check each site's terms and robots rules before adding a scraper.
- No credentials, API keys or personal data in the repo. Phase 2 secrets go in Actions secrets, never committed (the Supabase service role key especially).
- Contributor scrapers need a real fixture and a test. A maintainer reviews every scraper before it runs on the schedule. Do not run the cron from fork PRs.
- No automatic test retries. Trace flaky tests to a cause.
- Small, checked edits to shared files. Commit and push only when Todd asks. Commit messages in imperative mood.
- Mobile first: check 320px and 375px. Inputs are 16px so iPhones do not zoom. Tap targets 48px or more.
- Todd prefers no em dashes in prose. Keep writing plain.
