Historical v3.03 report. For this release see TEST-REPORT-v3.04.md.

# Baseline verification and v3.03 release

Checked on 2026-11-26. The source of truth for this check is your uploaded
`little-explorer-animal-quest-main.zip`, not a live repository or a previous summary.

## Confirmation

The uploaded repository's root website is an exact byte-for-byte match for the
previously delivered v2.03 website: **97 matching runtime files, zero changed,
zero missing**. This includes root `index.html`, `src/app.js`, `src/styles.css`,
`data/animals.json`, manifest, service worker, and original artwork.

The v3.01 archive retains 85 of those files byte-for-byte, modifies 12, removes
none, and adds the Version 3 interface, learning system, assets, and supporting code.
All 46 animal IDs, category assignments, original animal images, database name,
store name and state key remain compatible with the root v2.03 app.
This establishes the same code foundation. It does not independently reconstruct
how an earlier assistant executed its historical development process.

## The duplicate in your repository

Your ZIP also includes an older prototype under `public/`. Its app code differs
from the current root v2.03 app. The old README's local-server instructions serve
that older prototype. This is a plausible source of version confusion, although
repository files cannot establish which version your browser was running.

v3.03 has one complete app at the repository root. `public/index.html` is only
a compatibility redirect to `../`, not another copy. `public/sw.js` retires an
older worker scoped to that subfolder without deleting IndexedDB or caches.
Old unused files may remain in the online `public/` directory after a browser
overwrite; they are no longer loaded by that entry page. No deletion is required
for the supported root deployment.

The checked migration is from **root v2.03**, whose data uses the `kv` store and
`animalQuestState` key. The much earlier `/public/` prototype used separate
stores. Those stores are not deleted, but automatic conversion from that older
prototype is not included. Export its data before retiring it if it was used.

## Version 3 features carried forward

- Picture / Reading modes without resetting the current activity.
- Four learning themes and 24 defined concepts.
- Normally four or six discovered-animal choices (three with a small collection).
- Guided Look / Play / Explain plus challenges; two-attempt feedback.
- Visual detail panels, larger animal artwork, favorites and a companion.
- Parent learning summary, full-media backup and restore.
- Existing discoveries, handmade animals, mystery queue, and parent features.
- All 46 original animals. The proposed expansion to 100 is not part of this release.

## v3.03-specific changes

- Ready-to-serve source at the repository root, matching the uploaded website.
- Release shown as v3.03, updated 2026-11-26.
- New generated PWA build/cache identifier.
- Local launch scripts serve the root website, not the obsolete prototype.
- Root-level source tools and tests; no ZIP-unpacking workflow required.
- Documented browser upload groups; one deployment method: main / root.
- A preserved pre-v3 state snapshot and checks for upgrading v2.03 data.

Four animals' written facts (Bee, Butterfly, Frog and Zebra) were already revised
in v3.01. They are carried forward, not new unannounced changes in this package.
Scientific correctness was not independently re-researched during this packaging task.

## Test results from this run

- Static validation: PASS. 46 IDs, category counts, 92 fact entries, 24 concepts,
  48 reviewed learning assets, source wrappers and metadata checked.
- JavaScript syntax: PASS.
- Image decoding: PASS for 181 PNG/WebP files.
- HTTP file checks: PASS, 414 responses across root and a repository-style subpath.
- Service-worker contract tests: PASS, 19 checks in a Node VM. Not a native
  offline-browser test.
- Isolated Chromium interface checks: PASS, 19 checks with simulated storage.
- v2.03-format upgrade checks: PASS, 14 checks with synthetic old-format data and
  simulated storage. Profile, discoveries/photos, custom art/drafts, mysteries,
  reveal queue, settings and quiz count survive normalization and save/reload.
- Native-origin browser suite: BLOCKED by this environment's
  `net::ERR_BLOCKED_BY_ADMINISTRATOR` when navigating to the local test server.
  Its raw report records FAIL because the test cannot start. This is not a pass.
- Physical Android/iPhone cameras, install/reinstall, native IndexedDB migration,
  offline reload and PWA update from the installed v2.03 still need device testing.

No personal journal data was used in tests. The app ships with no test discoveries.
No files were uploaded to GitHub, no Pages settings were changed, and no public
website was deployed on your behalf.

Full matching hashes are in `BASELINE-COMPARISON.json`. Raw test reports are
in `docs/test-results/`. Test scripts are in `tests/`.
