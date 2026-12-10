# Tylex GW2 App Depository — Project Notes

## Goal

Keep the site in small, easy-to-review files without changing how the live
site looks or works. Keep the Map and Wiki buttons, links between apps, and
existing direct URLs working.

## Status

The roughly 5 MB `index.html` has been split. `STRUCTURE.md` is the map of
the result: which file holds what, how the page starts, and the rules for
editing the parts. Read it before changing the shell.

## File layout

- `index.html`: Page skeleton (header, navigation, admin workbench, pop-up
  window, footer) and links to the files below.
- `css/`: The stylesheets, applied in number order.
- `js/shell-loader.js`: Downloads the shell parts, joins them in order into
  one private function and runs them. Holds the list of parts.
- `js/shell/`: The shell script, one file per section.
- `js/shell-hook.js`: The AI bridge / module script hook.
- `assets/themes/`: Theme background pictures, one file per theme.
- `STRUCTURE.md`: The file map and editing rules.
- `PROJECT-NOTES.md`: This plan, verification checklist, and open questions.
- `.github/copilot-instructions.md`: Rules for Copilot when working in this
  repository.
- Module `.html` files in the repo root: unchanged by the split.

There is no build system. Do not introduce one without the owner's approval.

## Working on the split files

1. Find the file in `STRUCTURE.md` and change only that file where possible.
2. Move or change one section per pull request, so regressions are easy to
   trace.
3. Run `node scripts/audit-security.js`. It must end with "OK".
4. Review the diff for unexpected changes, then test the branch in a
   browser preview before merging. Record what passed and what was not
   tested in the pull request.

Possible later tasks (each needs the owner's approval first):

- Cut the single long click handler in `js/shell/38-click-actions.js` into
  one handler per page.
- Load a page's part only when that page is first opened.

## Before merging each pull request

- Open the affected app from the home page and from any existing direct
  link. Refresh it and check that browser Back still works where expected.
- Test the Map and Wiki buttons and any other affected links between apps.
  Verify that each opens the same destination, with the same item or
  location selected where applicable.
- Check the preview on desktop and mobile. Look for new console errors,
  missing files, or requests that fail when opening the moved section.
- If the change is intended to improve speed, compare first-load transfer
  size and load time before and after with the cache disabled and the same
  network settings. Also check how long the moved section takes to open.

## Guardrails

- Work on a branch and open a pull request. Never push directly to `main`.
- Keep one task per branch and list the changed files and test results.
- Do not change site content, features, or Public / Whitelist / PIN settings
  as part of the split.
- This repository is public. Do not commit PINs, whitelist entries, admin
  secrets, or API keys. Do not invent GW2 data or prices.

## Open questions

- How will we preview and test each branch before it reaches the live site?
- Should the shell version number be raised for the split release?
