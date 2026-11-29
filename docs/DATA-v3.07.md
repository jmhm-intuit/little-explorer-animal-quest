# v3.07 data and generator review

## Exact basis

The supplied v3.06 deployment ZIP, the v3.07 Data-Driven Quiz Plan, prior card audit, and user decisions about held previews, size descriptions, photo replacement and protection of parent work. No private journal data was inspected. Catalog remains 50; stable IDs and original artwork remain unchanged.

## One source of membership

All 27 active concepts use a predicate with domain size, food, habitat, group or relatives. Active runtime templates no longer contain matches/contrasts arrays. Animal records contain normalized trait evidence and provenance. `docs/v306-concept-migration-input.json` is an audit-only historical snapshot, not a second runtime answer source.

The generator evaluates match / nonmatch / unknown. Missing, conflicting, unreviewed or unpublished custom data remains unknown. Food/habitat negatives were moved from inherited explicit contrasts into scoped nonmatches. They mean useful counterexamples for the authored typical-food/habitat question, not universal assertions that an animal can never consume/use something.

## Review limits

This migration did NOT independently fact-check all 100 written facts or settle every species/breed. `catalog-checked` means structurally normalized from the inherited catalog, not a new scientific endorsement. The size bands are app conventions, not numeric thresholds in height, length, wingspan or mass. We retained 30 prior size-assessment examples and kept 20 ambiguous examples out. Dog has a descriptive Small-to-Big range; other excluded broad cards show their inherited illustrated example with explicit qualification. This fixes blank information without inventing exact measurement or adding those animals back into grading.

Targeted correction: Snail is represented as a mollusk (gastropod), while the earthworm example is an annelid. Relevant primary references:
- Australian Museum, Snails and slugs: https://australian.museum/learn/animals/molluscs/snails-and-slugs/
- Australian Museum, Australian earthworms: https://australian.museum/learn/animals/worms/australian-earthworms/

Known broad 'related' display groupings distinguish closer relatives from broad animal groups. Cards and questions use explicit fields rather than relabeling Invertebrate as Mollusk. Food and habitat cards render the same positive traits the quiz queries; supplemental parent facts retain their original provenance.

## Selection policy

Preferred board sizes are six or four, with three as a limited-collection fallback. Correct count is chosen from FEASIBLE counts, always 1 <= correct < total. When unconstrained, weights are 4 choices: 1/2/3 correct at 10/60/30 percent; 6 choices: 1/2/3/4 correct at 10/30/40/20 percent. Feasibility and recent-singleton avoidance affect real-catalog distributions. These are product defaults, not learning-science constants.

The entire discovered eligible pool is available, including other size groups as contrasts. Handmade animals cannot enter assessment merely because a parent supplied tags. Family examples are independent and may be undiscovered; they do not unlock cards. Optional size examples no longer consume scarce positive candidates. Examples and baked-in animal cues are excluded from every answer choice.

## Variety and continuity

Deterministic seeds plus content revision, discoveries and history reproduce a question. Recent boards compare sorted animal IDs, not their positions; reverse Tiny/Small boards share the same signature. Scored option/answer sets and examples are frozen for the current round and persisted with selections, attempt state and history revision. A fixed explorer is kept through a session.

A repeat within the recent window is supported practice, not independent transfer evidence. A four-animal collection cannot provide unlimited unique boards. The generator tries other feasible boards/concepts or returns no suitable question rather than inventing evidence. A mixed session does not silently override a deliberately selected topic filter.

## Information and testing are separate

Synthetic tests validate algorithms and internal consistency, not biological accuracy, child comprehension, or real-device reliability. Independent content review and family testing remain explicit publication gates. No claim of new animal/food/measurement data gathered from user photographs.
