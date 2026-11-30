# Northeast Ohio trail status

One place to see mountain bike trail conditions across Northeast Ohio, instead of
checking a different website for every park.

**Status: phase 1 (scraping). Early and unfinished.**

## How it works

1. A scraper per source reads that source's public status page or status account.
2. Every scraper returns the same shape (`id`, `system`, `name`, `access`,
   `notes`, `sourceUpdatedAt`, `sourceUrl`). `access` is always `open`, `closed`
   or `unknown`. Unrecognised wording becomes `unknown`, never a guess.
3. A GitHub Action runs every 2 hours and publishes `status.json` to the `data` branch.
4. If a source breaks, its last good data is kept and the source is flagged
   (`ok: false`) so the app can say "not updating".
5. From the second failure in a row, each scheduled run is marked failed, after
   the data is published, until the source works again.

Status always links back to the source and shows the source's own update time.
We only republish what these public pages already show. Check the park's own
page before you ride.

## Sources

| Source | Status |
| --- | --- |
| Cleveland Metroparks | Parser tested against a real page snapshot. |
| Summit Metro Parks (Hampton Hills) | Latest post from the park's Bluesky account. |
| CAMBA / Trailforks | No usable source found yet. |
| Cuyahoga Valley NP (East Rim) | Not started |

## Develop

```sh
npm install
npm test
npm run scrape   # writes data/status.json
npm run css      # builds the page styles
python3 -m http.server --directory web   # then open http://localhost:8000
```

Node 20 or newer. Scrapers have no network in tests. They parse saved HTML in `fixtures/`.

## Phase 2 (planned): rider reports

Signed-in riders add a report using fixed choices only (no free text):
`access` (open, closed, unknown) and `condition` (dry, tacky, damp, wet, sloppy,
snow, ice, downed trees), with a server-set timestamp. Reports are stored
separately from scraped status and shown beside it, each with its own age.
Planned stack: Supabase (Postgres, magic-link email login, row-level security),
rate limit of one report per trail per user per 30 minutes, reports fade after 48 hours.

```sql
create table trail (
  id uuid primary key default gen_random_uuid(),
  system text not null, name text not null, slug text not null unique,
  unique (system, name)
);
create table source_status (
  trail_id uuid primary key references trail(id),
  access text not null check (access in ('open','closed','unknown')),
  notes text, source_url text not null,
  source_updated_at timestamptz, scraped_at timestamptz not null default now()
);
create table report (
  id uuid primary key default gen_random_uuid(),
  trail_id uuid not null references trail(id),
  user_id uuid not null references auth.users(id),
  access text not null check (access in ('open','closed','unknown')),
  condition text not null check (condition in
    ('dry','tacky','damp','wet','sloppy','snow','ice','downed_trees')),
  created_at timestamptz not null default now(),
  hidden boolean not null default false
);
create index on report (trail_id, created_at desc);
```

## License

MIT for the code. Trail status data belongs to the sources it comes from.
