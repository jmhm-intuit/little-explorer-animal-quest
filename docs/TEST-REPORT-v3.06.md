# v3.06 verification report

Date: 2026-11-27. Tested package: v3.06, built from the supplied v3.05 archive. No private journal data or production deployment was used.

## Executed checks

| Check | Result |
| --- | --- |
| JavaScript syntax and static release validation | PASS. 50 stable IDs, 100 fact entries, 27 concepts, retained 48 v3 assets plus five new cue/diet assets. |
| Inherited interface/behavior regressions | PASS: 95 checks. Discovery, search, confirmation, Current/New photo handling, cancel/failure rollback, favorites, parent feedback/gate, mysteries and reveals, learning and backups. |
| New v3.06 interface/data/layout checks | PASS: 136 checks. Count slots, no pre-check correctness leak, overflow, milk/egg/bowl cues, full size strip, runtime data guards, three-card layout, long-name indicators and preserved state. |
| Legacy v2.03-shaped state upgrade | PASS: 14 checks with a simulated kv adapter. Photos, custom cards, unfinished mysteries, ready reveals, favorites, settings and the old-state snapshot retained. |
| Static HTTP serving | PASS: 458 responses match source bytes under root and a repository subpath. |
| Service-worker contracts | PASS: 19 checks for scoped caching, safe waiting update, prior-cache retention and offline-route behavior in a deterministic worker harness. This is not native offline testing. |
| Art decoding/transparency | PASS: all five new WebP images decode; fully transparent outer margins. Original animal artwork/IDs and fact texts are unchanged. |

The interface checks render real DOM/CSS in isolated Chromium. Persistence is an explicitly simulated key-value store. Synthetic discoveries exist only in ephemeral test sessions; none are included in default app state.

New-layout coverage includes 320x640, 360x740, 375x667, 390x844, 412x915, 768x1024, 1440x1000 and 844x390. Check remains in the tested default viewport; larger accessibility text is allowed to scroll rather than be clipped. Real physical touch size still needs device testing.

## Important limits

Native browser navigation to the local web server is blocked in this execution environment (`net::ERR_BLOCKED_BY_ADMINISTRATOR`). No native IndexedDB, actual camera, physical Pixel/iPhone, installed-PWA update, or live-site deployment success is claimed. The HTTP test is a server/file integrity test, not a browser integration test. The service-worker test is a contract harness, not proof of actual airplane-mode behavior.

The included `tests/browser_smoke.py` provides a separate native-browser test for an environment permitting local web navigation. It is not marked as passing here.

The source audit covers the four bundled additions plus affected membership and size rules. It does not inspect private handmade cards or establish that all original animal facts are newly reviewed. The five size groups remain an editorial learning guide, not a calibrated cross-species measurement scale.

## Device acceptance checklist

1. Export a Full backup from the old app and keep it private.
2. Deploy to the SAME site address; open online and accept the available update.
3. Verify v3.06, 50 baseline animals, and your existing discovery/photo counts.
4. Confirm the full size strip has one highlighted target. Seagull/Pelican/Crab/Owl and generic Duck/Chicken must not be graded by size.
5. In a food question, confirm the food sits in a bowl; nectar stays a flower/drop.
6. Before selection, count the question-mark slots. Select a wrong animal: it fills a neutral slot until Check. Select more than required: choices remain visible with an amber count warning.
7. Check one correct answer from a multi-answer round: one green slot, empty remaining slots, no early reveal or red for unselected animals.
8. Test mammals, birds and reptile help with a child; confirm milk refers to babies and eggs are not taught as an exclusive group rule.
9. Test three-, four-, and six-choice boards, rotation and longer names.
10. Take a first photo, then a replacement; verify the extra photo-choice step appears only for the replacement.
11. Link a mystery, then publish a handmade mystery. The pending entry disappears only after success and the child reveal remains available.
12. Close and reopen the installed app offline; verify artwork, journal and learning work and the previously saved photo remains.
13. Export and restore a full backup on a disposable/test profile before relying on it for device transfer.

No Google Play certification, educational-effectiveness validation or public deployment is implied by these checks.
