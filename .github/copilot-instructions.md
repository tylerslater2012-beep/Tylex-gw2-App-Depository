Read PROJECT-NOTES.md in the repo root before starting any task.
It holds the plan, the file layout and the open questions.

## Rules
- Do not change site content, UI or features without the owner's approval.
- Never commit secrets: no PINs, whitelist names, admin secrets or API keys.
  This repository is public.
- Work on a branch and open a pull request. Never push to main.
- One task per branch. Do not edit a file that another open branch is changing.
- Do not change access settings (Public / Whitelist / PIN). The owner
  controls these from admin mode on the live site.
- Use real GW2 data and pricing only. Do not invent values.
- index.html has been split. Read STRUCTURE.md for the file map before
  changing the shell. The shell script is in js/shell/ (one file per
  section); js/shell-loader.js joins the parts in the order of its PARTS
  list into one private function.
- Do not wrap a shell part in its own function, do not add import/export,
  and do not attach shell functions or data to window. A new part must be
  added to the PARTS list or it never runs.
- Change one section per pull request, keep behaviour identical and check
  paths and load order after each change.
- Keep each file small enough to read in one pass (aim for a few hundred
  lines).
- Run `node scripts/audit-security.js` before opening a pull request.
- Describe every change in the pull request and list the files touched.
