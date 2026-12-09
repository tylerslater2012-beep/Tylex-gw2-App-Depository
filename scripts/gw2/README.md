# GW2 data refresh

Scheduled job (every 6 hours, or run it by hand from the Actions tab) that:

1. Reads the current game build from the GW2 API (`/v2/build`).
2. Reads the official update notes copied on the GW2 Wiki (`Game updates/YYYY-MM-DD`) and builds `data/gw2/patch-ledger.json` (entries tagged by mode: pve, wvw, pvp, all).
3. Reads MetaBattle build pages listed in `data/gw2/config.json` (CC BY-SA, credited) and takes each page's chat code, last-updated date and the patch it says it is current for.
4. Decodes each chat code and resolves specialization, trait and skill names through the GW2 API.
5. Writes `data/gw2/audit.json`: for each build, the WvW patch changes that touch its skills or traits since the page was last updated, and whether the page is behind the latest patch.
6. Optional: if `AI_API_URL`, `AI_API_KEY` and `AI_MODEL` repository secrets exist (any OpenAI-compatible chat endpoint), it adds a short AI explanation labelled unverified. Without them the AI step is skipped.

Results are pushed to the `data-refresh` branch for review. Nothing is auto-merged.

## Status
First version. The decoder, mode tagging and notes parser were tested offline against sample data; the live API, wiki and MetaBattle calls have not been run yet. Check the first run's log and the `unresolved` counts in `data/gw2/builds.json`.

## Safety
- Only api.guildwars2.com, wiki.guildwars2.com and metabattle.com are contacted by the data steps (allowlist in `pipeline.py`).
- Scraped text is only parsed as data. It is never executed or placed in a shell command.
- The job aborts if the ledger shrinks by more than 30 percent.
- Secrets are only read from the environment and never printed or written to files.
- Extending sources: add a category entry to `config.json`. Check a site's terms before adding it.
