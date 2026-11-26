# Little Explorer: Animal Quest - v3.03

Discover real animals. Unlock your animal journal.

**Full editable application code; already built and ready to publish.**
`index.html` belongs at the repository root. This is not an image-only package,
not a nested source ZIP, and not a React/npm project.

## Verified foundation

Your uploaded `little-explorer-animal-quest-main.zip` has a root website exactly
matching the original v2.03 runtime (97/97 files). Version 3 extends that same
foundation. Read `docs/VERIFICATION.md` for the comparison and test limitations.

## Browser-only deployment

Follow **UPLOAD-GUIDE.md**. Extract this ZIP locally. Upload extracted files to
GitHub, not the ZIP. Use Settings -> Pages -> Deploy from a branch -> main -> /(root).
There is no required custom workflow and no required build step.
The 175 artwork files need two browser upload batches; the other files form a
third batch. Prefer a temporary branch and merge all batches together.

The `public/` directory is just a redirect for older bookmarks. Never deploy it
as the main application or add a second application copy there.

## What is included

- 46 animals with original approved art, locked silhouettes, and two facts each.
- Camera/photo picker, confirmation, discoveries and mystery review.
- Parent-created animals and safe deletion; parent guide and feedback email.
- Picture/Reading modes, four learning themes, 24 concepts, multi-animal choices.
- Visual learning feedback, two attempts, favorites, companion and parent summary.
- Full-media backup/restore and local data storage. No online animal database.
- PWA installation helpers, offline asset snapshot, consent-based future updates.

## Files

- `src/app.js`: discovery, original app/state logic and routing.
- `src/v3-ui.js`, `src/v3.css`: Version 3 visual interface.
- `src/v3-learning.js`: guided learning and multi-animal quizzes.
- `data/animals.json`, `data/learning-content.json`: editable bundled content.
- `assets/`, `icons/`: actual artwork, not screenshots of an app.
- `src/pwa-runtime.js`, `sw.js`, manifest: offline/install/update support.
- `public/index.html`: compatibility link to the real app at the root.
- `tools/`, `tests/`, `docs/`: optional developer tools, tests and evidence.

## Preview locally (optional)

Use Python 3.10+ for the optional developer tools.
Double-click START-HERE-MAC.command / START-WINDOWS.cmd, or run:

```sh
python3 start-local.py
```

Open http://localhost:5173 . Stop the old server first; do not casually change
hostnames or ports because browser storage belongs to the previous origin.
A deployed phone PWA should be opened through HTTPS.

## Editing code later

Everything is editable plain HTML, CSS and JavaScript. No npm install required.
After developer edits, refresh generated data wrappers and the offline cache:

```sh
python3 tools/build_site.py --no-dist
python3 tools/validate_release.py --site .
```

Without `--no-dist`, the build tool also produces a clean `dist/` site for other
hosting methods. The already-built root is the supported browser-upload layout.
Do not upload `dist/` as another competing entry point.

Tests:

```sh
python3 tests/http_smoke.py --site .
node tests/service-worker.test.cjs
python3 -m pip install -r requirements-dev.txt
python3 -m playwright install chromium
python3 tests/browser_smoke.py --site .
python3 tests/isolated_ui.py
python3 tests/upgrade_from_v203.py
```

Native browser tests were blocked here; isolated UI and simulated migration tests
passed. Details and raw results are in `docs/VERIFICATION.md`.

## Protect your family's journal

Do not commit backup files, personal photos, avatars, or private data. Existing
root-v2.03 keys and IDs are retained. The app makes an internal pre-v3 snapshot
before normalizing old state, but that is not an independent backup. Use a full
backup after the update and store it outside the repository. Older metadata-only
exports omit media. Keep the same website address and browser profile, and do not
clear site data to force an update.

This package has not been uploaded, deployed or submitted to Google Play.
