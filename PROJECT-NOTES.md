# Tylex GW2 App Depository — Project Notes

## Goal

Split the roughly 5 MB `index.html` into smaller, easier-to-review files
without changing how the live site looks or works. Keep the Map and Wiki
buttons, links between apps, and existing direct URLs working.

A file split alone does not make the site faster. To improve first load,
identify what the landing page does not need immediately, defer loading it
where practical, and measure the result before claiming a speed gain.

## File layout

- `index.html`: Current starting point. Keep the page shell and shared
  navigation here during the initial split.
- `PROJECT-NOTES.md`: This plan, verification checklist, and open questions.
- `.github/copilot-instructions.md`: Rules for Copilot when working in this
  repository.
- Extracted files: Choose paths after mapping the existing code. Keep modules
  small enough to review comfortably. Do not introduce a new build system
  as part of the first extraction.

## Refactor plan

1. Map the app sections, embedded data, shared code, and navigation in
   `index.html`. Note which sections depend on the same data, element IDs,
   event handlers, or initialization order.
2. Pick one small, self-contained section for the first pull request.
   Move it without changing behavior or data. Treat any later change to
   when files load as a separate task, so regressions are easier to trace.
3. Review the diff for unexpected changes, then test the branch in a
   browser preview before merging. Record what passed and what was not
   tested in the pull request.
4. Repeat one section at a time. If embedded data is a good candidate for
   extraction, preserve its structure and values, and verify that every
   app using it still works. Do not migrate a backend database as part of
   this refactor.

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

- Which section has the fewest dependencies and is best for the first move?
- Which embedded data is shared across apps, and which belongs to just one?
- Which existing URLs, section IDs, and Map/Wiki link parameters need to
  stay unchanged?
- How will we preview and test each branch before it reaches the live site?
