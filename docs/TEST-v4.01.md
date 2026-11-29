# v4.01 verification - 2026-11-29

## What was actually executed

- 32 report-model and PIN checks using Node's real WebCrypto/PBKDF2 implementation.
- 49 Chromium DOM/layout checks with simulated localStorage and a Python PBKDF2 adapter. Form input, PIN setup/recovery, separate draft storage, preview consent, disabled unconfigured email, clipboard fallback, relocking, exports, single-discovery deletion, game regression, erasure and stale-window blocking were exercised.
- 5 focused simulated fallback-erasure failure checks. Refused deletion preserved state; partial deletion froze writes and was NOT reported as a successful erase.
- 14 simulated legacy-journal normalization/upgrade checks. These are not physical IndexedDB migration tests.
- Existing quiz generator: 12,999 seeded catalog rounds plus 20,000 balancing-fixture rounds.
- Existing quiz play limits: 14 tests; 20,000 seeded transitions, 83,374 assertions.
- 494 HTTP file-response checks at root and a GitHub-style repository subpath.
- 19 deterministic service-worker contract checks.
- All runtime JavaScript syntax, file references, relative paths, manifest identity and precache files validated.
- Byte comparison confirmed v3.08 animal data, learning content, quiz engine, limit model and play controls are unchanged.
- Readiness checker correctly reports NOT READY because contact/retention/owner review and Android validation are incomplete.

## Important limitations

Real-origin browser navigation to localhost and an intercepted test origin is blocked here with ERR_BLOCKED_BY_ADMINISTRATOR. The supplied `tests/v401_native.py` was attempted but could not reach the app. Consequently:

- Native IndexedDB erase transactions, persistence and two-tab coordination are not proven by this run.
- Browser-native WebCrypto was not exercised in the DOM environment. Real cryptographic behavior was tested separately using Node WebCrypto; DOM flow uses a clearly labeled Python PBKDF2 test adapter.
- Real clipboard/email-client handoff, camera permissions, Android Back, physical-device idle/background behavior, native cloud backup/transfer and service-worker install/update need device testing.
- Email URL serialization was tested, but no email was sent and no support inbox exists in the release configuration.
- No application was deployed to the user's GitHub account. No Android package or Play submission was created.

## Device acceptance gate

Use a DISPOSABLE test journal for destructive tests; back up the real journal first.

1. Update on the same HTTPS address. Verify all discoveries, photos, favorites and the existing parental question count remain.
2. Configure a six-digit PIN, save the recovery key externally, leave parent tools, and verify PIN is required to return.
3. Wrong PIN fails; five failures pause attempts. Recovery key sets a new PIN without erasing journal data. The old recovery key should no longer work.
4. Enter a report, leave/reopen offline, preview it and verify only reviewed text and opted-in technical details appear. No auto upload/attachment occurs.
5. Copy and text download work or give the manual-copy fallback; email remains disabled until supplied owner settings are verified.
6. Full journal backup excludes PIN credentials/support draft; restore must retain the existing device's PIN. Test on a separate browser profile.
7. Cancel total erasure; data remains. Confirm erasure on disposable data; active and migration data, PIN and report draft are gone after reload.
8. Open a second current-release tab before erasure; it must stop saving stale data. Close all older-version windows beforehand.
9. Read privacy notice without PIN and while offline after full app download.
10. Confirm camera, discovery confirmation, mystery reveal, handmade drafts, four/six-card quiz and parental cap still work on Pixel and iPhone.

## Deployment-helper verification

11 checks passed against a temporary local bare Git repository: dry run, no-copy behavior, full source copy/commit/push, clean working tree, rollback branch, idempotent second run, dirty-tree refusal, wrong-branch refusal and checksum refusal. A transport-only shell shim reports the expected GitHub URL while all Git traffic stays in the local fixture. Two earlier runs stalled with a slower Python transport shim; the final shell-shim run completed. The production helper was not modified to bypass its repository checks. No GitHub account or live app was contacted.
