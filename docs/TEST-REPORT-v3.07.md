# v3.07 verification report

Release candidate: v3.07, updated 2026-11-27. Runtime build ID: 58d9155ac869c615.
Basis: supplied v3.06 complete release, approved v3.07 plan and screenshot feedback. Current public website was NOT modified. Tests use synthetic journal data, never the user's journal.

## Completed checks

| Suite | Result | Evidence and scope |
|---|---|---|
| Static validation | PASS | 50 stable animal IDs, 100 retained written facts, 27 predicate templates, 235 precached runtime URLs, data/fallback consistency, image/path existence, JS syntax, original database keys. Not a scientific validation of every fact. |
| Seeded real-catalog generator | PASS | 12,999 valid rounds from 13,000 seeded attempts over full, partial and tiny discovery collections. One attempt returned no eligible board safely. |
| Controlled balancing fixture | PASS | 20,000 additional seeded rounds, 10,000 four-card and 10,000 six-card cases, check answer-count weights without real catalog constraints. |
| Invariants and coverage | PASS | 14 named generator test assertions, including determinism, unknown/conflicting evidence, custom exclusion, independent examples, dynamic new-attribute fixture, clear versus variable sizes, insufficient candidates, ample-pool repeat avoidance. |
| Actual Chromium DOM | PASS | 65 interaction/layout checks with simulated key-value persistence. Includes injected failures, hold-to-peek, selections/tries, fixed guide, frozen resume, draft publish/edit, private preview, relock, first/repeated photos, resolved mystery, full image-inclusive backup/restore. |
| Legacy journal normalization | PASS | 14 checks with v2.03-format synthetic journal; existing identities, photos, custom art, mysteries, settings and reveal records preserved. |
| HTTP file serving | PASS | 472 byte-exact responses for root and repository-style subpath. This is Python HTTP, not native-browser navigation. |
| Service-worker contracts | PASS | 19 simulated worker checks. Not real installed-app/offline evidence. |
| Deployment helper | PASS with test-scope limitations | 10 checks across temporary local clone/bare remote. A full copy/commit/push cycle and an idempotent second invocation completed. Only Git's reported get-url was shimmed to simulate the allowed GitHub host; actual writes and push were local. Combined error-case harness timed out; checks completed individually are counted, an incomplete custom-workflow test is not. No user GitHub remote was contacted. |

## Observed variety

All-catalog mixed sessions produced 3,000 rounds and 2,801 distinct unordered boards; no recent-repeat practice flags in that ample-pool scenario. Correct counts in those six-card rounds: one 520, two 982, three 1,017, four 481. This distribution reflects concept availability, not only raw weights.

The Huge test produced 800 rounds: 604 with two correct animals and 196 with one. The old unconditional one-answer behavior is removed; no scarce size example is reserved unnecessarily.

Balanced unconstrained four-card fixture: one correct 983, two 6,036, three 2,981. Six-card fixture: one 980, two 3,047, three 3,986, four 1,987. These are design defaults, not scientifically optimal percentages.

Tiny four-animal collections still repeat. The generator recognizes recent repeats and marks them as supported practice; it does not manufacture new animals or claim understanding from a shuffle. A 600-round ample-fixture check additionally exercised immediate duplicate-set avoidance, outside the headline catalog totals.

Every emitted round was checked for unique discovered options, known predicates, at least one correct and one nonmatching choice, accurate answer count, disjoint teaching examples (including baked cues), frozen revision and stable seeded identity.

## Important limitations

- Native local-origin browser navigation was blocked in this environment (net::ERR_BLOCKED_BY_ADMINISTRATOR). Real IndexedDB, service-worker installation/update, camera, OS interruption and offline reopening were NOT passed here. A separate native test script is supplied for an unrestricted environment.
- Synthetic data verifies logic, not child comprehension or complete biological truth. Food/habitat evidence remains scoped and partly inherited; all 100 facts have not received a new independent scientific review. Twenty ambiguous size examples remain excluded from grading.
- One private draft is supported, not a multi-draft manager. Opening a different editor asks before replacing the draft. Storage failure is surfaced; an OS that terminates the page before a write commits cannot be guaranteed to preserve unsaved keystrokes.
- The parent math gate is casual friction, not adult identity verification or legal parental consent.
- Feedback is still the existing explicit parent email action, not anonymous collection. No new public privacy-policy page, Android wrapper or Play Store submission is included.
- New food dish is a reusable CSS illustration, not a newly generated raster art file. Existing food art is reused. No font files or personal photographs are shipped.

## Physical-device / family acceptance before public publishing

1. Make a Full backup on the existing origin and keep it outside GitHub. Install the update without clearing site data; confirm photos, counts, favorites, custom cards and open rounds survive.
2. Camera: grant/deny/cancel; first photo saves without chooser; current/new/cancel only when a photo already exists; count increments once.
3. Peek: hold each locked animal, release, drag to scroll, rotate, background and return; silhouette restores and discovery count never changes.
4. Question: read the visual cue without narration by an adult, select multiple animals, observe empty/filled slots, correct a partial answer and continue. Use different examples to check transfer, not just enjoyment.
5. Size: see Dog range and useful excluded-animal descriptions; explain that enlarged stickers are not measured animals. Confirm same explorer in size rounds.
6. Parent: edit fields/image, leave for an external image tool, return through the gate; draft and edited published card retain their identities/photos. Check private preview creates no discovery/reveal.
7. Storage: simulate capacity/error conditions on a disposable journal; failed deletes must not disappear after a later success. Verify full restore on a separate test device/profile, not your only journal.
8. Offline/update: all artwork and eligible questions load after complete download; an update waits for safe acceptance. Same origin/profiles preserve local state.
9. Android Back/rotation/small viewport: actions remain reachable, larger accessibility text can scroll safely, touch and keyboard previews have clear cancellation.

## Traceable evidence

- tests/quiz-generator.test.cjs and docs/SYNTHETIC-RESULTS-v3.07.json
- tests/v307_interactions.py and docs/INTERACTION-RESULTS-v3.07.json
- tests/upgrade_from_v203.py, tests/http_smoke.py and tests/service-worker.test.cjs
- data/content-review-v307.json and docs/ATTRIBUTE-COVERAGE-v3.07.csv

No real journal, live deployment or user repository was modified by these tests.
