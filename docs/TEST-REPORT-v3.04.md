# v3.04 verification report

Tested source: the supplied v3.03 root application, extended locally.

PASS: static release validator; all JavaScript syntax, 49 IDs, 98 fact entries,
27 active learning concepts, all media references and 216 offline URLs.
PASS: 434 HTTP response/byte checks at root and repository-style paths.
PASS: 19 service-worker contract checks in a simulated worker environment.
PASS: 14 legacy v2.03-format normalization/upgrade checks with simulated kv storage.
PASS: 53 real-DOM interaction/layout checks in Chromium with a simulated store.

## What the 53 checks cover
- Fresh journal has 49 locked cards
- Existing 46 IDs retained and three additions start locked
- Continuous search matches Seagull alias
- Animal selection does not unlock before confirmation
- Back preserves search
- First photo saves directly, no photo chooser
- Photo compressed and dated
- Existing photo triggers chooser without changing count
- Photo choice requires explicit selection
- Keep current records encounter once and retains photo/date
- Cancel leaves count and photo intact
- Keep new replaces photo and records exactly once
- Failed photo save rolls back picture/count
- Cancel a mystery photo choice preserves reveal queue
- Mystery reveal consumed only after successful encounter save
- Previously discovered but photo-less animal skips chooser
- Saved photo uses full phone width and useful height
- Tap to enlarge photograph works
- Favorites/companion preserved
- Teaching example can be an undiscovered animal
- Showing unseen examples leaves their journal cards locked
- One Play click starts a question, not topic/lesson menus
- Question starts directly in play phase
- Four or six choices remain
- Examples never overlap answers or distractors
- Seeing teaching examples does not alter discoveries
- Question target stays visible
- No correctness signal before checking
- Reading mode preserves round and selection
- Partial answer shows only one correct animal and no red
- Missed correct choices stay neutral on attempt one
- No mandatory retry button
- Unchanged second tap cannot consume an attempt
- Retry directly on board can succeed
- Next starts another question directly
- Food-only session stays food-only
- Wrong selected answer shows red X
- Final reveal shows missed answers after two tries
- Size questions do not require cat/rabbit discovery
- Person reference stays same height in both cues
- Check button visible without scroll at 375x667
- No horizontal overflow at 375x667
- Check button visible without scroll at 390x844
- No horizontal overflow at 390x844
- Check button visible without scroll at 412x915
- No horizontal overflow at 412x915
- Check button visible without scroll at 768x1024
- No horizontal overflow at 768x1024
- Check button visible without scroll at 1440x1000
- No horizontal overflow at 1440x1000
- All 27 concepts preserve discovered-only choices and disjoint examples
- Full backup includes photos/favorites/history
- No JavaScript page errors

## Explicit limitations

Browser URL navigation to both local and intercepted HTTPS test origins returned
ERR_BLOCKED_BY_ADMINISTRATOR in this environment. Therefore the DOM tests load the
actual scripts/styles/assets into an isolated document and use a simulated store.
They do NOT establish native IndexedDB durability, a live service-worker install,
camera permissions, iPhone/Pixel installation, or real PWA updates. Native-origin
tests remain in tests/browser_smoke.py for an unrestricted environment.

The art was visually inspected on light/dark grounds. The normal quiz layouts were
checked at 375x667, 390x844, 412x915, 768x1024 and 1440x1000. Accessibility zoom may
scroll instead of clipping content; physical touch/zoom still needs device testing.

No claims are made about proven educational outcomes. Size-group boundaries are
curated broad examples; family testing is needed to validate understanding.

## Device acceptance checklist

- Back up the existing journal; update at the SAME URL without clearing storage.
- Confirm old photos, counts, favorites, custom cards and history remain present.
- Discover each new coastal animal; reload and then reopen offline.
- First photo saves without chooser; repeat photo offers Current/New.
- Keep current, keep new, cancel, and mystery-linked existing-photo cases.
- Four/six choices and Check remain visible in the actual phone browser viewport.
- Picture/Reading toggle does not reset the current question or selections.
- Partial answer has one green result and no premature reveal of missing answers.
- Five questions can be played without topic/lesson navigation; exit stays obvious.
- Installed-app update, camera denial, full backup/restore, low-storage handling.

This package has NOT been deployed or submitted to Google Play.

## Quiet deployment helper

The separately supplied helper passed shell syntax validation and a dry-run check
with no checkout file copies. A complete commit/push run was verified against a
TEMPORARY LOCAL BARE REPOSITORY, with GitHub URL validation shimmed only inside that
private test. It printed five concise progress/result lines and did not open a pager.
No push was made to the user's GitHub repository. Full logs are stored locally.
Some initial fresh-repository test runs exceeded their execution budget; no successful
result is claimed for the unfinished multi-case test runs. The completed local update
run, static validation and explicit dry-run checks are the evidence reported here.
