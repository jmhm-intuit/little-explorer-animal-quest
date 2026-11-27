# v3.05 content and behavior notes

Source: supplied little-explorer-v3.04-deploy.zip. Existing 49 animal records are
unchanged. Added one Owl record, keeping all previous IDs and the storage schema.
New category counts: Pets 8; Farm 8; Bugs 9; City 8; Wild 7; Zoo 10 = 50.

## Owl

Approved source artwork: a_cute_cartoon_watercolor_watercolor_style_owl_ill.png.
The existing illustration was cropped, lightly cleaned of exterior alpha noise,
and converted to padded transparent WebP derivatives. It was not redesigned.
Display name: Owl. Example species: American Barn Owl; category: Wild; kind: Bird.
Child text is illustrative, not a species-identification guide.

Facts:
- An owl uses sharp hearing to find small animals in the dark.
- The barn owl's heart-shaped face helps guide sounds toward its ears.

Sources for the example's diet, habitat, facial disk and hearing:
https://www.allaboutbirds.org/guide/American_Barn_Owl/lifehistory
https://www.allaboutbirds.org/guide/American_Barn_Owl/id

Owl is added to the reviewed Birds concept and to broad non-bird contrasts. It is not
added to every dietary or habitat question by string matching. The broad Owl card is
excluded from scored size questions. Existing size labels/assignments are unchanged.

## Unified learning

One visual-text presentation replaces the user-facing Picture/Reading toggle. Existing
preferences/history survive migration. New history records use mode: visual-text.
Family/group questions always have at least one independent relevant example. Where
possible two examples are reserved before choosing the board. All examples are outside
both answers AND distractors. Examples may be undiscovered without affecting completion.
A concept without an independent family cue is ineligible, rather than displayed with
an empty generic tree. Same-board help uses a modal that preserves selections/attempts.
Family visual scaffolding is recorded as supported, not independent success.

Before Check, every selected animal appears in the tray with a neutral blue marker,
whether right or wrong. After Check, selected correct cards are green/check, selected
wrong cards red/X. Missing answers remain unmarked on attempt one. The tray is the sole
answer-progress display. A revision is required before the second attempt.

Size diagrams are broad schematic bands, not centimeters, weight, or exact scale. The
same explorer height and baseline are used within each pair. No precise size knowledge
is inferred from the enlarged answer-card drawings.

## Mysteries

Pending includes explicit pending and old records with no status. Resolved records stay
stored for continuity but do not render in the pending queue. Successful link/publication
stores mysteryId in its reveal and a resolved animalId on its source. Save errors restore
both arrays and source state. A duplicate resolution cannot create another card/reveal.
Revealing the animal consumes its reveal only after the photograph/discovery save succeeds.
Current/New photo choice is still shown only if there is an old and a new photo.

## Feedback and parent navigation

Home has a prominent Share Feedback entry after journal progress and before the map.
It leads to parent?tab=feedback, not directly to email. A successful gate preserves the
feedback destination. Parent overview and Guide have matching links and a Feedback tab.
The existing email recipient is unchanged. No hosted form, anonymous submission,
analytics, or network collection endpoint is introduced. The parent initiates the mailto.
Adult state is reset when moving to child routes. This is not strong authentication.
