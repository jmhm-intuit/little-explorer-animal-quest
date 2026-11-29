# Little Explorer: Animal Quest v3.07

Discover real animals. Unlock your animal journal.

Complete editable, prebuilt root website based on the supplied v3.06 release. No npm build, account, cloud database or external runtime API is needed. This is a release candidate for family and physical-device testing, not a Google Play package.

## Changes

- 27 authored question templates now query shared animal traits instead of hand-maintained per-question answer lists.
- Three outcomes: known match, known scoped nonmatch, unknown. Missing or conflicting information is not automatically wrong.
- Four/six choices normally, three for limited eligible collections. Weighted feasible answer counts; no empty-answer or all-correct scored boards. Recent animal combinations and reversed comparisons are recognized regardless of position.
- Deterministic seeded rounds, frozen answer keys/revision, persisted selections and attempts. Repeated or hinted success is supported practice, not independent understanding.
- Huge size practice can use both Elephant and Giraffe as answers. Size cues no longer reserve a scarce animal merely to repeat it as an example.
- Animal-specific descriptive size group, illustrated example, or range stays visible independently of assessment eligibility. Dog shows a range. No photographed animal is measured.
- Hold a locked animal picture to peek; release, move to scroll, leave or interrupt to hide. A keyboard/accessibility equivalent is provided. Nothing is unlocked or saved by previewing.
- Neutral cream/teal food dish rendered by reusable CSS, with the existing food illustration layered above. No new downloads, paw branding, cutlery or baked-in shadow. Nectar and baby milk cues remain distinct.
- Explicit groups prevent Snail and Worm being shown as fellow mollusks. Gardens, flowers and rocks no longer fall back to the house illustration.
- Journal mutations are staged and serialized. Live state changes only after successful persistence, protecting against failed deletes leaking into a later save.
- Handmade fields and artwork autosave as a private draft, can be resumed, previewed and edited. Published IDs, photos and discoveries are preserved when editing. Parent tools relock on background/pagehide or two minutes of inactivity.

Preserved: 50 original animal IDs, category totals and artwork; 100 written fact entries; existing database/store/key, discovery photos/counts, favorites, companion, mysteries/reveals, conditional Current/New photo choice, full backups, feedback email, offline PWA scope.

## Important content boundary

This is a structural and consistency review, NOT a new biological validation of every inherited statement. Explicit v3.06 food/habitat evidence was migrated to each animal with provenance. Their coverage is partial. Thirty previously eligible size examples remain app-journal conventions; twenty ambiguous/broad examples stay out of size assessment. All fifty have descriptive size information. Independent biological/educator review and child testing remain publication gates. See docs/DATA-v3.07.md and data/content-review-v307.json.

## Deploy in Codespaces

Make a private Full backup first. Upload `little-explorer-v3.07-deploy.zip` and `deploy-little-explorer-v3.07.sh` to the existing repository root, then:

```bash
cd /workspaces/little-explorer-animal-quest && git pull --rebase --quiet origin main && bash deploy-little-explorer-v3.07.sh little-explorer-v3.07-deploy.zip
```

This commits and pushes to origin/main. Keep the ZIP compressed; no chmod or separate artwork upload. The helper checks origin/branch, refuses dirty tracked files and collisions, creates a local safety branch, and stages only release paths. It never resets or force-pushes. `--dry-run` validates without copying, committing or pushing. Detailed diagnostics go to a temporary log; no pager opens.

Pages continues using main / root. A push is not proof that Pages has finished publishing. Nothing has been uploaded to GitHub on your behalf.

Alternative: unzip and commit the archive CONTENTS at repository root yourself. Do not combine manual copying with the script method. `public/` is only a redirect for old bookmarks, not a second application.

## Preserve the journal

Keep the same HTTPS address and browser profile. Do not uninstall or clear storage to update. After Pages succeeds, open online, use Parent Settings > Check for updates / Save & update, or close all old app windows and reopen. Confirm v3.07, Updated 2026-11-27.

The state is extended in place. No test discoveries are shipped. Full backups include draft pictures and learning history; keep them out of the public repository. Earlier metadata-only exports cannot restore images.

## Run locally and test

```bash
python3 start-local.py
# Separate terminal, when running developer checks:
python3 tools/build_site.py --no-dist
python3 tools/validate_release.py --site .
node tests/quiz-generator.test.cjs
python3 tests/v307_interactions.py
python3 tests/upgrade_from_v203.py
python3 tests/http_smoke.py --site .
node tests/service-worker.test.cjs
# Native IndexedDB/service-worker suite, on an unrestricted local machine:
python3 tests/browser_smoke.py --site .
```

Playwright/Chromium are developer-test dependencies only; see requirements-dev.txt. Isolated UI tests use simulated persistence. They do NOT prove native IndexedDB, offline updates, installation, camera or device interruption behavior. Version-specific v3.03-v3.06 tests/docs are retained as historical evidence; v3.07 tests and docs govern this build.

## Code locations

`src/quiz-engine.js`: pure data-driven generator. `data/animals.json`: single animal attribute record. `data/learning-content.json`: authored templates. `src/v3-learning.js`: live quiz. `src/state-store.js`: transaction queue. `src/v307-ui.js` / `v307.css`: cards and dish. `src/parent-drafts.js`: private editing, draft protection and relocking. `src/peek.js`: transient preview. `tools/build_site.py`: generated fallback data, offline cache and build identity.

Feedback still uses the existing parent-gated email action. No anonymous form/backend was created. This update is not a public-store readiness certification.
