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
- index.html is about 5 MB. Move one section at a time into its own file,
  keep behaviour identical and check paths and load order after each move.
- Keep each new file small enough to read in one pass (aim for a few
  hundred lines).
- Describe every change in the pull request and list the files touched.
