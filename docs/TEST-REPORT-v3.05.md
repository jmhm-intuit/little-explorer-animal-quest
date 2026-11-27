# Little Explorer v3.05 - verification report

Version: v3.05. Build: b0e83052e33f067d. Release date: 2026-11-26.
Based on the actual supplied v3.04 complete root application.

## Executed and passed

- Static release validator: 50 unique animal IDs; 100 fact entries; 27 active concepts;
  48 previous reviewed learning icons; new Owl original and sticker assets;
  all JavaScript syntax, relative URLs, manifest identity, database keys.
- 440 HTTP response/byte checks against root and repository-style subpaths.
- 19 service-worker contract checks in the Node mock worker environment.
- 14 legacy v2.03-format upgrade checks in simulated key/value storage.
- 95 real-DOM Chromium interface and responsive-layout checks, simulated persistence.
- Owl transparency checks: outer padding is fully transparent in both WebP derivatives.
- Visual review of Home feedback, parent feedback, horse-family cue, size cue,
  neutral selection, partial feedback, and landscape quiz screenshots.

## Test scope and honesty

The UI checks execute the actual app JavaScript and DOM, but use an explicit simulated
storage adapter and data URLs for local media. They are not native IndexedDB tests.
Local browser URL navigation was attempted and blocked with ERR_BLOCKED_BY_ADMINISTRATOR.
Therefore real service-worker activation/offline reload, device storage persistence,
physical camera permissions, Android/iPhone installation, external email-app handoff,
and actual GitHub Pages deployment were NOT validated here.
HTTP checks use a real local HTTP server but not browser navigation.
No real child/family usability study was conducted. Screenshots use synthetic discoveries.

## Exact DOM checks

- Fresh journal has 50 locked cards
- Existing 46 IDs retained and four additions start locked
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
- Home feedback shortcut visible
- Home contains no mailto link
- Home feedback requires grown-up gate
- Gate preserves feedback destination
- Feedback explains email privacy and asks about both experiences
- No automatic external navigation after gate
- Leaving adult tools relocks parent gate
- Returning from Home asks again
- Pending queue hides old resolved records, keeps legacy unfinished record
- Failed mystery link preserves pending status and no new reveal
- Link removes mystery from pending queue immediately
- Double-click creates exactly one reveal with source ID
- Linking mystery does not unlock animal prematurely
- Surprise remains reachable on Home
- Mystery reveal unlocks Owl once and removes reveal
- Only matching source mystery advances to revealed
- Failed handmade publication rolls back card and reveal
- Failed handmade publication retains photo and pending source
- Publish resolves mystery and creates one card/reveal only
- Pending UI empty; published creature remains in collection
- Unified Play starts a question directly
- No Picture/Reading toggle on game or Home
- Horse question shows actual independent example animals
- Header has no conflicting question-mark answer slots
- Question remains visible, including text
- Four/six answer choices preserved
- Unchecked selection is blue/neutral, not correct
- Tray immediately includes a wrong selection without marking it wrong
- Selection indicator is in prominent bottom strip
- Tray tap deselects the animal
- Partial success marks only the selected correct card
- Partial feedback includes correct thumbnail and empty slots
- Repeated unchanged Check cannot consume second attempt
- Second try success; final explanation retains the question
- Next opens another question directly, retaining topic filter
- Wrong selection is red with X on card and tray
- Second incomplete try reveals unselected correct answers
- Selection keyboard focus survives rendering
- Home Play resumes an unfinished question and selection
- Help opens explanatory dialog without changing current answers
- Help is counted as support, not independent performance
- All 27 concepts retain discovered-only choices and independent examples
- Owl participates in reviewed bird concept
- Owl excluded from scored size bands
- size Check stays in viewport at 320x640
- size has no horizontal overflow at 320x640
- family Check stays in viewport at 320x640
- family has no horizontal overflow at 320x640
- size Check stays in viewport at 375x667
- size has no horizontal overflow at 375x667
- family Check stays in viewport at 375x667
- family has no horizontal overflow at 375x667
- size Check stays in viewport at 390x844
- size has no horizontal overflow at 390x844
- family Check stays in viewport at 390x844
- family has no horizontal overflow at 390x844
- size Check stays in viewport at 412x915
- size has no horizontal overflow at 412x915
- family Check stays in viewport at 412x915
- family has no horizontal overflow at 412x915
- size Check stays in viewport at 768x1024
- size has no horizontal overflow at 768x1024
- family Check stays in viewport at 768x1024
- family has no horizontal overflow at 768x1024
- size Check stays in viewport at 1440x1000
- size has no horizontal overflow at 1440x1000
- family Check stays in viewport at 1440x1000
- family has no horizontal overflow at 1440x1000
- size Check stays in viewport at 844x390
- size has no horizontal overflow at 844x390
- family Check stays in viewport at 844x390
- family has no horizontal overflow at 844x390
- Same-sized human reference in size comparison
- Tiny magnifier has connecting line and target is not a dropdown
- Full backup retains photos, favorites, learning and reveal queue
- No uncaught page errors

## Device checklist before publishing

1. Back up the current journal with Full backup. Update at the same URL/browser profile.
2. Verify v3.05 and 50 baseline animals; Owl starts undiscovered.
3. Home Feedback -> grown-up check -> dedicated Feedback tab -> email preview.
   Verify recipient/subject, no attachments, and no send until you choose Send.
4. Leave adult tools and verify the gate is requested on returning.
5. Confirm first-photo saving and the conditional Current/New dialog for an existing photo.
6. Resolve a mystery by linking and another by publishing. Both leave the pending list;
   their child reveals remain on Home. Reload and verify persistence.
7. In a family question, verify examples differ from ALL answer cards.
8. Select multiple choices. All thumbnails appear blue before checking. Partial success
   reveals no missed cards; changing a selection enables the second attempt.
9. Rotate the phone; confirm the action remains reachable and images are not clipped.
10. Reopen offline and after screen lock/backgrounding. Verify real IndexedDB data,
    camera permissions, update adoption, and full backup/restore on a spare profile.

## Scope not included

No public deployment, APK/AAB, Google Play submission, hosted anonymous feedback endpoint,
new audio, identity-verifying parental controls, or claim of complete publication readiness.
Older docs/TEST-REPORT-v3.04.md is historical only.

## Deployment helper verification

- bash -n passed.
- 10 isolated helper checks passed: intended remote identities; unrelated remote refusal;
  quiet/no-editor settings; exact ZIP hash and per-file checksum verification; complete
  runtime files; v3.05 metadata; bad-archive rejection; traversal rejection; safe staging.
- A fuller temporary-local-repository exercise validated, copied and committed the package,
  but the tool timed out during the local Git push. That push is NOT counted as passed.
  No public GitHub repository was modified or contacted for that test.
- A live push and Pages publication must still be performed in the user's Codespace.
