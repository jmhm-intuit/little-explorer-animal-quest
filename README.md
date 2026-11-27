# Little Explorer: Animal Quest v3.05

Discover real animals. Unlock your animal journal.

## Full editable, prebuilt web application

This release extends the supplied **v3.04 root website**, not the old public/ prototype.
HTML, CSS, JavaScript, local animal data, artwork, tests, and build tools are included.
There is no npm build or remote database dependency. Existing animal IDs and the
IndexedDB database/store/key are retained. No test discoveries are shipped.

## New in this release

- One visual-first learning interface. Short questions stay visible; no Picture/Aa toggle.
  Existing presentation preferences remain in old backups without changing past results.
- Whole-card selection with a prominent bottom strip. Blue means selected; green/check
  and red/X are used only after checking. The answer tray shows every selected animal.
- Family prompts show real, relevant example animals. Examples never overlap the current
  answer board; unseen examples do not unlock cards. Four/six choices remain supported.
- Size cues retain an equal-sized explorer, show a clearer extent bracket, connect the
  tiny magnifier to its object, and distinguish the target without a dropdown arrow.
- Home Play resumes an unfinished question. Topic choice is optional. Two attempts,
  same-screen retry, final explanation, and direct Next are preserved.
- A visible Home feedback card leads through the grown-up check to the new Feedback tab.
  The guide and parent overview link there too. The existing mailto action is retained,
  not replaced with an anonymous form; nothing is sent without the parent's email action.
- Adult tools relock when navigating back to child screens. This is casual friction,
  not identity verification. Background timeout/PIN changes are not included.
- Owl joins Wild: **50 animals**, all 100 existing/new fact entries, and 27 concepts.
- Resolved mysteries disappear from the pending queue immediately after a successful
  link/publication; their photo, history, and child surprise reveal are preserved.
  Duplicate activations are guarded; failed saves roll back pending state.
- Existing large photo preview, first-photo instant save, conditional Current/New choice,
  favorites, companion, full backup/restore, install help, and offline cache are preserved.

## Deploy

Keep the separately supplied ZIP compressed and use the separately supplied helper:

```bash
bash deploy-little-explorer-v3.05.sh little-explorer-v3.05-deploy.zip
```

This creates a commit and pushes to origin/main. No chmod, npm install, or Git pager is
needed. The script checks a clean main branch and origin state, validates checksums,
creates a safety branch, and stages only release paths. It never force-pushes or deletes
unrelated files. --dry-run checks without copying, committing, or pushing.

For your Codespace, after uploading both files through the GitHub website:

```bash
cd /workspaces/little-explorer-animal-quest && git pull --rebase --quiet origin main && bash deploy-little-explorer-v3.05.sh little-explorer-v3.05-deploy.zip
```

Do not use the helper after manually copying uncommitted app files. The alternative
manual method is to unzip and commit the CONTENTS directly at repository root.
GitHub Pages should continue to publish main / (root). No settings change is required
if that was already working. A push is not proof of a completed Pages deployment.

## Keep the journal safe

Make a **Full backup** in Parent Settings before updating. Keep it out of GitHub.
Use the same site URL and browser profile. Do not uninstall or clear storage to update.
Open online, use Check for updates / Save & update, or close all old windows and reopen.
Confirm v3.05 in the footer. A pre-update backup can still be restored after this update.

## Feedback privacy

Feedback is the existing email method, with the existing owner address unchanged.
The Home link itself does not expose or open email. The parent screen explains that
sending email identifies the sender's address; no journal photos, names, or backups are
automatically attached. Device information is an optional field, not collected here.
The recipient address remains in public source code. A hidden support alias or hosted
feedback form needs a separately configured destination and is NOT claimed by this build.

## Run / maintain

```bash
python3 start-local.py
python3 tools/build_site.py --no-dist
python3 tools/validate_release.py --site .
python3 tests/v305_interactions.py
python3 tests/browser_smoke.py --site .
```

The application entry is ./index.html. ./public/index.html only redirects old bookmarks.
Source files: src/app.js (state/parent/discovery), src/v3-learning.js (learning),
src/v3-ui.js (journal/home), src/photo-review.js, src/v305.css (new styles).
Data: data/animals.json and data/learning-content.json. Existing artwork remains; the
approved Owl is in assets/animals/Wild/owl.webp and assets/animal-stickers/owl.webp.

See docs/CONTENT-v3.05.md and docs/TEST-REPORT-v3.05.md for exact scope and limitations.
Older docs labeled v3.04 are historical, not the specification for this release.
