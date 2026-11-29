# Future release: consecutive-correct explorer awards

Status: proposed design, not implemented in v3.08. No award is shown, no streak
counter is running, and no new badge artwork is needed for this release.

## Requested milestones

Award permanent medals for 10 and 25 consecutive fully correct answers:

| Track | 10 milestone | 25 milestone |
| --- | --- | --- |
| Overall, across learning topics | Explorer 10 | Explorer 25 |
| Size & comparison | Size 10 | Size 25 |
| Food & diets | Food 10 | Food 25 |
| Homes & habitats | Homes 10 | Homes 25 |
| Animal groups & relatives | Families 10 | Families 25 |

For this proposal, 'category' means the four learning topics, not the discovery
collections Pets/Farm/Bugs/City/Wild/Zoo. One diet question can span many discovery
collections. Confirm terminology when implementing that later release.

## Proposed scoring for review

- A complete correct answer means the selected set equals the full answer set:
  no missing animals and no incorrect selections. Count questions, not each card.
- Prefer the first submitted answer for a correct-answer streak. A successful
  second try remains positive supported practice, not another streak point.
- Ordinary on-screen visual cues are part of the question. Explicit help or a
  revealed answer is supported practice; propose pausing rather than punishing
  the child for asking for help. Finalize this policy before release.
- A wrong first submission resets the current overall streak and the streak for
  that question's topic only. Earned medals never disappear.
- An unrelated topic neither advances nor resets a different topic's streak.
- Stopping, changing day, backgrounding, or reaching a parental cap does not
  reset a streak. This is NOT a daily streak or a timer.
- Reaching a parental cap never offers a child an extra question to chase a medal.
  Earned medals can be celebrated on the stopping screen, without pressure.
- Do not retroactively infer a clean streak from an incomplete 120-entry history.
  Store permanent counters/earned milestone IDs in a future migration and begin
  from a clearly defined point. Separate supported practice from learning evidence.

## Preparation included in v3.08

Saved final-result records now explicitly include `success`, `firstAttemptCorrect`,
`topic` (already present), `attempts`, `usedHint`, `hadDemonstration`, question ID,
content revision and play-session ID. Existing records are left untouched. This
adds audit clarity; it is not a milestone implementation or an educational claim.
