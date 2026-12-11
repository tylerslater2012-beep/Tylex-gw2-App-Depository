# Code Map

This is a read-only map of the current app shell and its Map/Wiki integrations.
It does not propose changing site behavior or access settings.

## Map and Wiki paths

| Area | Source and path |
| --- | --- |
| Map module registration | `index.html:2100-2110` registers `tyria-interactive-map`, its `tyria-interactive-map.html` hint, and map-related handles. That HTML file is not present in this checkout. The resolver at `index.html:2973-3050` explicitly excludes it from repository-file fetching; the payload must come from a bundle or an Owner Admin attachment. |
| Search → Map | Universal Search renders a Map action at `index.html:3926-3936`. Its delegated handler at `index.html:17145-17149` calls `handleShowItemOnMap` (`index.html:3364-3420`), which finds the map app and queues item ID/name, layer, quantity, and waypoint context as a `TYLEX_GW2_DEEP_LINK` (`index.html:3971-3987`). The shell displays a prompt instead if the target module is not attached, unlocked, or ready. |
| Search → Wiki | Wiki search uses the MediaWiki API (`index.html:1448`, `3517-3551`). Search results carry a `wikiUrl` and render an external Wiki link with `target="_blank"` and `rel="noopener noreferrer"` (`index.html:3926-3940`). The shared page URL helper is at `index.html:6807-6810`; other shell pages also create direct Wiki links. |
| Fishing Tracker → Map/Wiki | `fishing-tracker.html:3487-3512` saves the active route payload and posts route-sync/open-module messages to its parent. The button wiring is at `fishing-tracker.html:5267-5271`. Fish and daily-catch entries render external Wiki links (for example `fishing-tracker.html:3048`, `4178`, and `4695`). |

## Shared state and coupling

- The shell owns the API/account state and app registry. Its shared module bundle includes the token, account, wallet, characters, bank/shared/material inventory, achievements, recipes, item catalog, Trading Post prices, build ID, and sync status (`index.html:3083-3102`).
- The public-only bundle deliberately omits the token, account, character/inventory data, account achievements, and account recipes (`index.html:3174-3198`). The iframe messaging boundary also checks app trust and unlock state (`index.html:3104-3172`). Any future module move must preserve those boundaries.
- Map hand-offs depend on shell navigation, module readiness, the queued deep-link contract, and shared item metadata; the Map module is not a self-contained section available to extract from this checkout.
- The shell also embeds a base64 public fallback for the Fishing Tracker and hydrates it into bundled payloads (`index.html:1439`, `1518-1536`). Keep this fallback and the payload resolver together unless a separate task maps and tests the packaging behavior.

## Lowest-risk first extraction candidate

Candidate: the Legal, Privacy & External Data Credits modal renderer,
`openLegalCreditsModal` (`index.html:5074-5145`). Its source list and markup are
contained in one function; its only shell dependencies are `escapeHtml` and
`openModal`, and the existing delegated trigger is `open-legal-credits-modal`
(`index.html:1411`, `17029-17031`). It does not fetch data or read account/API
state, so it avoids the Map/Wiki navigation and sensitive shared-data paths.
Keep the trigger and modal behavior intact if it is extracted.

Do not treat this mapping as authorization to change content or behavior.
For the staged extraction and verification sequence, see `PROJECT-NOTES.md`.
