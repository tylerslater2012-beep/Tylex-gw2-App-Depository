# Site structure - where everything lives

This file is the map of the Depository shell (the main page of
tylexgw2depository.com). Read it first. It is written so that a person, or an
AI that can only see the files you paste into it, can find the right file
without reading the whole site.

## The short version

- `index.html` is now small (about 13 KB). It holds the page skeleton
  (header, navigation buttons, admin workbench, pop-up window, footer) and
  links to everything else.
- The look of the site is in `css/` (6 files).
- The behaviour of the site is in `js/shell/` (44 files, one per section).
- Theme background pictures are in `assets/themes/` (one `.jpg` per theme).
- The modules (Fishing Tracker, Black Lion terminal, Builds Generator and so
  on) are still their own `.html` files in the repo root. The split did not
  touch them.
- There is no build step. A file that is changed and merged is live.

## How the page starts

1. The browser reads `index.html` and the six stylesheets in `css/`.
2. The last tag in `index.html` loads `js/shell-loader.js`.
3. The loader downloads every file named in its `PARTS` list, joins them in
   that order inside one private function, and runs the result once. This is
   exactly the script that used to sit inside `index.html`; it has only been
   cut into files.
4. The loader then loads `tylex-fresh-cache.js`, `tylex-ai-bridge.js` and
   `js/shell-hook.js`, in that order.
5. The last part, `js/shell/44-start.js`, calls `bootDepository()`.

If a part cannot be downloaded, or has a typing mistake that stops it from
running, the page shows a small box naming the file and a Reload button, and
the browser console names the file and line.

## Rules for editing the shell parts (important)

- All parts share ONE private scope. A function or variable defined in any
  part can be used in any other part. Do not add `import`, `export`, or wrap
  a part in its own `(function () { ... })();`.
- Do not attach shell functions or data to `window`. Keeping them private is
  what stops the API key, owner checks and PIN data from being reachable from
  the browser console or from a module.
- Each part must be complete JavaScript by itself: never start a function in
  one file and finish it in another.
- New file? Put it in `js/shell/`, give it the next sensible number, and add
  its name to the `PARTS` list at the top of `js/shell-loader.js` in the
  position where it should run. A file that is not in the list never runs.
  Keep `start` last.
- Never write the characters `</script` or `<!--` in a part (use `\x3c`
  instead of `<`, as the existing code does). The Export Google Sites Bundle
  tool places the whole shell inside one script tag.
- Buttons are wired by `data-action="..."`. The action names are handled in
  `js/shell/38-click-actions.js`. A new button needs a new `if (act === "...")` there.
- Text that comes from the GW2 API, the wiki or a user must go through
  `escapeHtml()` before it is put into the page.
- Run `node scripts/audit-security.js` before opening a pull request. It
  checks every part, the joined script, the loader list, the stylesheets and
  the theme pictures, and it runs automatically on every pull request.

## Where do I change ...?

| I want to change | Open |
| --- | --- |
| Header, navigation buttons, admin workbench, footer text | `index.html` |
| Colours, spacing, fonts used everywhere | `css/01-base.css` |
| The look of one page | the matching file in `css/` (table below) |
| What a button does | `js/shell/38-click-actions.js` (search for its `data-action` name) |
| A page's content | the `...-page` part for that page (table below) |
| The list of modules, their file names and versions | `js/shell/04-app-registry.js` |
| Who may open a module (public / whitelist / PIN logic) | `js/shell/06-access-live-status.js` (settings themselves are changed by the owner in admin mode, not in code) |
| A theme's colours or picture | `js/shell/40-theme-table.js` and `assets/themes/<theme-key>.jpg` |
| When a theme is chosen | `js/shell/41-theme-engine.js` |
| What happens at start-up | `js/shell/42-boot.js` |
| The shell version number | `SHELL_VERSION` in `js/shell/01-config-storage.js`, plus every place the version text appears in `index.html` (meta tag, title, footer) |
| A module itself (Fishing Tracker etc.) | its own `.html` file in the repo root |

To find a function by name, use the GitHub search box on the repository
("repo:tylerslater2012-beep/Tylex-gw2-App-Depository functionName").

## Stylesheets (`css/`)

Applied in number order. `06` holds the contrast fixes and must stay last.

| File | Lines | What it styles |
| --- | ---: | --- |
| `css/01-base.css` | 344 | Design tokens, page layout, header, apps dropdown, badges, buttons, admin workbench, vault cards, tables |
| `css/02-event-timers.css` | 195 | Event Timers page |
| `css/03-pact-supply.css` | 201 | Pact Supply (PSNA) page |
| `css/04-api-explorer-festivals.css` | 193 | API Explorer page and Festivals & Events page |
| `css/05-todo.css` | 156 | To Do List and Daily Tasks pages |
| `css/06-apps-modals-contrast.css` | 219 | Apps directory, modals, toasts, inputs and the contrast fixes that must stay last |

## Shell parts (`js/shell/`)

Listed in the order they run.

| File | Lines | What is inside |
| --- | ---: | --- |
| `01-config-storage.js` | 105 | Constants, safe localStorage wrapper, readers for the embedded bundle containers |
| `02-vault-indexeddb.js` | 278 | IndexedDB vault: API key, account profiles, PIN unlocks, page caches, To Do list, attached module files |
| `03-hash-utils.js` | 263 | Checksums, PIN hashing, version compare, escapeHtml, toasts, icon URL checks, gold format, fetch with timeout |
| `04-app-registry.js` | 208 | Default app registry; saving and loading apps, whitelist, module locks, version history, PIN unlocks |
| `05-state.js` | 375 | The shared state object used by every page |
| `06-access-live-status.js` | 358 | Owner / whitelist / PIN checks, live module status sync, modal open and close, rate backoff |
| `07-module-payloads-messaging.js` | 326 | resolveAppSrcdoc (finds a module's HTML), data shared with modules, quick-jump and batch-attach windows |
| `08-deep-links-search-data.js` | 307 | Deep links between modules; Universal Search categories and wiki search sync |
| `09-item-search-page.js` | 534 | Universal Search page and the achievement detail window |
| `10-self-audit.js` | 191 | Built-in self-audit: CSP allowlist check, integrity checks, resource fact-check |
| `11-account-inventory.js` | 527 | Account item aggregation, sorting and achievement point summary (data for the API Explorer) |
| `12-navigation-chrome.js` | 458 | Apps dropdown, URL hash routes, saved-account switcher, legal/credits window, header (renderChrome) |
| `13-valuation-efficiency-model.js` | 605 | Home audit strip, item valuation, gem prices, GW2Efficiency-style account value model, leaderboard sync |
| `14-home-page.js` | 756 | Depository Home page: reset clocks, Wizard's Vault, daily strip, account value section, vault section |
| `15-event-timers.js` | 539 | Event Timers: wiki sync, schedule building and the page |
| `16-pact-supply-parse.js` | 647 | Pact Supply: date and reset helpers, wiki schedule sync and parsing |
| `17-pact-supply-spotted-sync.js` | 491 | Pact Supply: spotted recipes, feed sync, share codes, import and relay windows |
| `18-pact-supply-item-resolve.js` | 610 | Item name to ID lookup (DataWars2, wiki), recipes and Trading Post listing helpers |
| `19-map-bonus-rewards.js` | 621 | Map Bonus Rewards: rotation, wiki parsing, prices, zone ranking; Pact Supply waypoint text |
| `20-pact-supply-pages.js` | 732 | Pact Supply page and its sub-tabs (Map Bonus, recipe pool, spotted) |
| `21-todo-data-sync.js` | 597 | To Do List: owned counts, recipes, material costs, storage and cloud sync |
| `22-todo-search-modals.js` | 398 | To Do List: search, detail and edit windows; Daily Task done/hidden helpers |
| `23-daily-tasks-data.js` | 491 | Daily Tasks: festival mapping and the default task groups |
| `24-daily-tasks-sync-modals.js` | 435 | Daily Tasks: account matching, wiki/API sync and the detail window |
| `25-todo-daily-pages.js` | 318 | Daily Tasks page and To Do List page |
| `26-festivals-data.js` | 771 | Festivals & Events: date helpers, wiki parsing, live sync, recurring schedule |
| `27-black-lion-sales-sync.js` | 522 | Black Lion sales: wiki/news sync and pricing |
| `28-black-lion-sales-page.js` | 381 | BLTC Sales page and the sale detail windows |
| `29-festivals-page.js` | 347 | Festivals & Events page |
| `30-api-explorer-page.js` | 588 | API Explorer page, Apps directory cards, PIN gate banner, input focus keeper |
| `31-patch-notes.js` | 672 | Patch Notes: cache, wiki and forum sync, and the page |
| `32-main-stage-render.js` | 208 | renderMainStage (chooses which page to draw, including the sandboxed module frame), navigateToView, renderAll |
| `33-bundle-export-import.js` | 216 | Export Google Sites Bundle, Import Bundle, Update Shell, file download, copy to clipboard |
| `34-split-site-support.js` | 156 | Helpers added by the split: export inliner and Fishing Tracker fallback fetch |
| `35-account-sync.js` | 496 | Live GW2 account sync (syncDeepAccountData, syncBuildAndAccount) |
| `36-admin-modals.js` | 219 | Audit & Versions window, PIN config, import bundle, update shell, whitelist, add / paste / edit app windows |
| `37-input-wiring.js` | 197 | Icon self-healing, file inputs, apps dropdown hover, PIN submit |
| `38-click-actions.js` | 1634 | The one click handler for every data-action button (a single long function) |
| `39-form-events-bridge.js` | 298 | Other listeners (mousedown, input, change, keys), debounced search, messages from module frames, footer |
| `40-theme-table.js` | 47 | Theme list: colours and background picture for each theme |
| `41-theme-engine.js` | 265 | Picks the theme (festival / expansion / bonus event / season) and applies it; hashchange listener |
| `42-boot.js` | 191 | bootDepository(): the start-up sequence |
| `43-contact-support.js` | 675 | Contact & Requests page, Support / Tip page, Ko-fi links, relay sync |
| `43b-window-sync.js` | — | Same-origin shell pop-outs, per-window follow, and safe navigation, theme and account-change synchronization |
| `44-start.js` | 10 | Starts the site (runs last) |

`38-click-actions.js` is long because it is one single function (the click handler
for the whole site). It was moved as it is; cutting that function into
smaller pieces would be a code change, not a move, and is a separate task.

## Other shell files

| File | What it is |
| --- | --- |
| `js/shell-loader.js` | Loads and joins the parts (see "How the page starts"). Holds the `PARTS` list. |
| `js/shell-hook.js` | The AI bridge / module script hook that used to be the second script in `index.html`. Unchanged. |
| `tylex-fresh-cache.js`, `tylex-ai-bridge.js` | Unchanged; still in the repo root. |
| `assets/themes/*.jpg` | 27 theme pictures. File name = theme key. Only the picture of the theme on screen is downloaded. |
| `scripts/audit-security.js` | The automated security and stability check. |

## What changed in behaviour when the file was split

The split moved code; it did not rewrite it. Three small adaptations were
needed so the site behaves the same with separate files:

1. Theme pictures were long text blocks inside the script. They are now
   `.jpg` files, and the theme list points at them.
2. `index.html` carried a second, embedded copy of the Fishing Tracker as a
   fallback. The page now fetches that copy from `fishing-tracker.html` a few
   seconds after start-up instead (`js/shell/34-split-site-support.js`). The embedded copy
   no longer has to be kept in step by hand.
3. Export Google Sites Bundle and Update Shell still produce one
   self-contained file: before saving, they put the stylesheets, the shell
   script, the hook and the theme pictures back inside it.

## Checking a change

- `node scripts/audit-security.js` must end with "OK".
- Open the site from a web server (GitHub Pages, or `python3 -m http.server`
  in the repo folder). Opening `index.html` by double-click does not work,
  because browsers do not let a page fetch its parts from `file://`.
- Check the home page, the page you changed, a module tile, a direct link
  such as `#psna`, and the browser Back button, at desktop and phone width,
  with the console open.
