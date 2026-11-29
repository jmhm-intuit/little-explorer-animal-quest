# Little Explorer: Animal Quest v3.08 - Test Report

Release date: 2026-11-28. Runtime build: `e511c705d59d4ccb`.
Scope: parent-controlled quiz question allowances, saved counts, and a gentle end-of-adventure screen. Fifty animals and the v3.07 learning content/generator are retained.

## Completed checks

| Suite | Result | Coverage |
| --- | --- | --- |
| Pure play-control logic | 14 tests passed; 20,000 seeded transitions; 83,374 assertions | Normalization, valid numeric limits, counting final questions once, duplicates, extension, lowering/removing caps, explicit resets, stale-session refusal. Seed 308. |
| New release UI | 46 checks passed | Real Chromium DOM with simulated key-value persistence. Parent gate, presets, custom settings, visible saved status, two-attempt count, celebration, repeat submission, reload, all entry routes, extension/removal, failed writes, backup/restore, screen widths. |
| Previous release UI regression | 65 checks passed | Peeking, card content, quizzes, retained photos, mysteries, drafts/editing, save failures, backup/restore and layout. |
| Legacy upgrade | 14 checks passed | Simulated v2.03-format state retains discoveries, photos, handmade data, favorites, settings and rollback snapshot. |
| Generator regression | 12,999 valid catalog rounds and 20,000 balancing-fixture rounds | Existing dynamic generator, valid answer sets and repetition behavior. No new factual validation implied. |
| HTTP asset routes | 478 responses passed | Root and repository-style subpaths return the expected runtime files. |
| Service worker contracts | 19 passed | Precache and activation behavior under test doubles. |
| Deployment helper | 12 passed | Full copy/validate/commit/push to an isolated local bare repository, dry run, safety guards, idempotence and unrelated-file protection. Remote identity query is simulated; no GitHub account is contacted. |
| Static checks | Passed | JavaScript syntax, version metadata, local asset references, stable IDs and unchanged database/state keys. |

## Expected product behavior

- Existing journals remain unlimited until an adult enables the cap. Ten is the suggested value, not a mandatory default.
- Scope is one local shared adventure, not a daily/per-child or operating-system limit.
- A completed question counts once regardless of accuracy. A retry is not a second question. An unfinished question does not count.
- The final answer and counter use the same staged save. A failed save consumes no allowance and shows no false completion.
- At the cap, every ordinary quiz entry route leads to the exploration celebration. Discovery, the journal, and card explanations stay available.
- Changing topics, Home, a same-window reload, and a simulated restore cannot reset the cap.
- Adult +5/+10 adds to the current adventure only. Removing a cap preserves progress. A confirmed new adventure resets allowance/bonus and discards an unfinished round, not history/discoveries.
- The full backup includes settings and counter. Native restore still needs a device check.
- Future consecutive-correct medals are only specified, not active. New history records preserve explicit first-answer correctness and topic for later review.

## Limitations

The real-origin browser test was attempted and blocked by `net::ERR_BLOCKED_BY_ADMINISTRATOR` for a local URL. UI tests therefore use the existing explicit in-memory adapter; they do not prove native IndexedDB, camera, device install, offline reopening, cross-window concurrency, or installed-app updates.

The parent gate remains the existing arithmetic check: casual adult friction, not strong identity verification. The local cap is not tamper resistant against clearing or modifying browser storage and does not control other devices, sites or activities. Simultaneous browser windows have not been validated.

All fixtures and preview screenshots use synthetic test discoveries. The released animal catalog contains no fake discovery records, private backup, child name or uploaded photo.

The inherited animal facts were not re-researched for this release. No claim of Google Play readiness or educational effectiveness is made.

## Phone acceptance checklist

1. Enable a three-question allowance, finish one correct and one two-attempt question, and confirm the counter reads two (not three).
2. Finish the third question and check the exploration message, available journal/camera, and parent-only extension.
3. Close/reopen the installed app offline and confirm that Play remains capped.
4. Ask a grown-up to add five questions; confirm exactly five remain and that adult tools relock when leaving.
5. Remove the cap; check that no discovery/photo/history is lost.
6. Start a fresh adventure after explicit confirmation; verify the configured count is reused and the one-time bonus is cleared.
7. Make a full backup and restore it in a separate test browser profile, checking images and the allowance.
8. Verify the unchanged photo-choice, pending mystery, peek and camera flows on Pixel and iPhone.
