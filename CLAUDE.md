# CLAUDE.md: Northeast Ohio trail status

Instructions and context for Claude (and humans) picking this project up in a new session.

## What this is
One place to see mountain bike trail conditions across Northeast Ohio. There are no public APIs for most sources, so scrapers read each park's public status page and publish one normalized `status.json`. Public repo, MIT, open to contributors. Owner: Todd (theckeler).

## Paused since 2026-12-10
Todd shut the project down for now. The Scrape and Publish page workflows are disabled and GitHub Pages is unpublished, so the site returns 404. Code and the `data` branch are still public. Do not turn anything back on unless Todd asks. The two week phase 1 clock is not running.

To turn it back on, first fix the schedule problem (known gap 1), then run:

```bash
gh api -X POST repos/theckeler/neo-ohio-trail-status/pages -f build_type=workflow
gh workflow enable pages.yml
gh workflow enable scrape.yml
gh workflow run scrape.yml
gh workflow run pages.yml
```

## Phases
- **Phase 1 (now): scraping.** Get this solid first.
- **Phase 2 (later): rider reports.** Signed-in riders submit fixed choices only, with a server-set timestamp. Schema sketch is in `README.md`. Do not start it until Todd says phase 1 is solid.

## Decisions so far
- Scrape every **2 hours** (`17 */2 * * *`, GitHub cron can start late). Show "checked X ago", not an exact countdown.
- Scraped data publishes to a **`data` branch** so `main` stays clean.
- `access` is only `open`, `closed` or `unknown`. Unrecognized wording becomes `unknown`. Never guess.
- A failing source keeps its last good trails and is flagged `ok: false`. One broken page never wipes data.
- `access` is `open` only when the whole status is "Open". Text starting with "Closed" is `closed`.
- From the second failure in a row, every Scrape run fails until the source recovers. Data is still published first (`scrapers/alerts.js`).
- Colors (Tailwind v4 tokens in `web/styles.css`): green = **Go ride**, red = **Closed**, amber = **Check first** (unknown) and **Go ride, but wet** (open with caution). Never color alone: each has a label and an icon (check, X, ?, drop). Stale data keeps its colors but gets a dashed border and a note like "Not updating. Last checked 3 days ago."
- Stale: our last successful check is older than **6 hours**, or the park's own update is older than **3 days**. Show the park update's age.
- **Go ride, but wet** waits for phase 2 rider reports. Never infer it from park notes.
- The public page will be hosted on **GitHub Pages**.
- Phase 1 is solid when **every planned source has run two weeks** with no unexplained failures.
- Phase 2 trust rules still to decide: whether one rider "closed" report changes the display, and rider reports fading after 48 hours (proposed).
- Phase 2 stack proposed: Supabase (Postgres, magic-link login, row-level security), one report per user per trail per 30 minutes.

## Sources
- Cleveland Metroparks: HTML status table.
- Summit Metro Parks (Hampton Hills): Bluesky public API, @smpmountainbike.bsky.social, linked from the park's website. The latest post is the status. Only a plain statement at the start of a post counts; partial, timed or unclear posts are `unknown`. Deleted posts leave the page on the next run but remain in `data` branch history.

## Layout
- `scrapers/` one module per source (`source`, `parse(html)`, `scrape()`), `normalize.js` shared rules, `validate.js` data shape checks, `run.js` runner logic and failure counts, `alerts.js` and `check-failures.js` repeated-failure alert, `index.js` entry point.
- `fixtures/<system>/` saved HTML for offline tests. Tests never use the network.
- `test/` Node's built-in test runner (`npm test`).
- `web/` the installable status page: `index.html`, `about.html`, `app.js`, `menu.js`, `status.js` (stale rules, tested), `install.js` and `install-mode.js` (header install button; iOS only gets written steps), `sw.js`, manifest and icons. It reads `status.json` from the `data` branch. Mostly used on phones, so keep it compact (tap targets stay 48px). A sticky area nav lists each source in the data. Tailwind v4 styles in `styles.css`, badge preview in `preview.html` (`npm run css`, output in gitignored `web/dist/`).
- Menu has only Trail status and About. Register and Log in are separate menu links added in phase 2.
- `.github/workflows/` `test.yml` on PRs, `scrape.yml` on the 2-hour schedule, `pages.yml` publishes `web/` to GitHub Pages when it changes on `main`.

## Known gaps, in priority order
1. Scheduled runs work but are far too rare. From 2026-12-01 to 12-10 GitHub started 19 of about 112 (all succeeded), 16 of 18 gaps were over 6 hours (median 12.1, longest 23.9), so the page was past its stale limit about half the time. No fix chosen yet. Options: an outside scheduler calling `workflow_dispatch` (needs a token held outside the repo), a more frequent cron that skips fresh data (no token, may not help), or a longer stale limit.
2. Install and offline use are not tested on a real iPhone or Android phone.
3. Next scraper: Cuyahoga Valley NP East Rim. CAMBA has no usable source yet: camba.us only links out, Trailforks allows data only through its approved API. Todd is looking into it (possibly X). Trailforks API needs approval and is unlikely for a personal project.
4. Cleveland Metroparks terms of use not checked (`robots.txt` disallows only `/admin`).
5. Source times have no zone and are read as Eastern.

## Ground rules
- Only republish what the source's public page already shows. Always link back and show the source's own update time.
- Be polite: clear User-Agent, one page per source per run, check each site's terms and robots rules before adding a scraper.
- No credentials, API keys or personal data in the repo. Phase 2 secrets go in Actions secrets, never committed (the Supabase service role key especially).
- Contributor scrapers need a real fixture and a test. A maintainer reviews every scraper before it runs on the schedule. Do not run the cron from fork PRs.
- No automatic test retries. Trace flaky tests to a cause.
- Small, checked edits to shared files. Commit and push only when Todd asks. Commit messages in imperative mood.
- Mobile first: check 320px and 375px. Inputs are 16px so iPhones do not zoom. Tap targets 48px or more.
- Todd prefers no em dashes in prose. Keep writing plain.
