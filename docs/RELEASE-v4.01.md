# Little Explorer v4.01 - privacy and feedback preparation

Release date: 2026-11-29. Base: supplied v3.08, unchanged 50-animal catalog and quiz content.

This is a complete deployable WEB/PWA update. It is not an APK/AAB, Play submission, legal opinion, privacy certification, or final Android packaging.

## Added

- Existing Home Feedback shortcut now opens a local form for problems, suggestions and animal-fact concerns after adult access.
- The form autosaves a separate local support draft, allows preview/copy/text download, and never automatically sends. Screenshots, photos, profile, journal data and quiz history are not attached. Optional device text is entered by the parent. Technical metadata is opt-in and allowlisted.
- Email handoff is implemented but DISABLED. No dedicated publisher support address or retention policy was supplied. The old personal mailbox was removed from active runtime code. This does not erase earlier public versions or repository history.
- Six-digit PIN setup, salted PBKDF2 hashes, one-time recovery key, failed-attempt cooldown, change/recovery flows and relocking. No math bypass after setup. Setup itself remains an adult-led onboarding activity, not proof of parental identity. The PIN is not encryption or a tamper-resistant device restriction.
- PIN required for report export, backup/restore and destructive tools. Existing journal and child play remain available without initial PIN setup. Configure the PIN before handing the app to a child.
- Public `privacy.html` and the same readable content in-app, cached with the app. Clearly labeled pre-release while publisher/contact/retention remain incomplete.
- Privacy & storage shows complete erase covering the journal KV store, migration snapshots, profile/avatar, private images, parent drafts, learning, settings, support draft and PIN. Public illustration caches remain. A nonpersonal erasure marker protects current-release tabs from writing stale state. Close old-version windows first; they cannot be retroactively patched.

## Local data and compatibility

Database `little-explorer-animal-quest-db`, store `kv`, journal key `animalQuestState` remain unchanged. No migration resets the journal. New records are `aqParentAccess-v1`, `aqSupportDraft-v1`, and `aqPrivacyEpoch-v1`. The first two are not part of journal backups. Recovery keys must be retained separately.

A failed primary IndexedDB erase leaves the original transaction intact. A partial fallback cleanup is not reported as success and freezes the window. Native IndexedDB behavior still needs device testing. Other-browser data, exported backups, device-library photos, clipboard copies and emails cannot be removed by app reset.

## Still blocked before Google Play

Publisher identity; dedicated verified support/privacy mailbox; actual received-report retention/deletion operations; final policy review; Android package selection/build/signing; permissions and plugin inventory; cloud backup/device-transfer configuration; real network inspection; physical device testing; Play audience/rating/Data Safety declarations and required testing.

No new animal, sound, analytics, advertising, remote feedback service, account or auto crash-report integration is added.
