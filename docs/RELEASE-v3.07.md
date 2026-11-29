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

