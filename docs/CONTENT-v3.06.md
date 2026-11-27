# v3.06 content review - v3 additions and linked quiz rules

Review date: 2026-11-27. Basis: actual v3.05 `data/animals.json`, `data/learning-content.json`, and rendering code. These contain 50 baseline cards and 27 concepts. Comparing baseline IDs with the original v2.03 inventory identifies four v3 additions: Seagull, Pelican, Crab and Owl. No new animal is added in this release.

## Scope and limits

This is a review of the four bundled additions and affected learning membership/size rules. It is not a complete new scientific signoff for all 50 inherited animals. Parent-created cards and photos live on individual devices: no private journal backup was supplied or inspected. They are not modified. Original IDs, category choices, photos, counts, favorites, mysteries and reveal records are retained.

`data/content-review-v306.json` contains exact before/after field changes and source URLs. External URLs are documentation; the app does not call those websites at runtime.

## Findings and decisions

| Animal | Verified / retained | Change and assessment decision |
| --- | --- | --- |
| Seagull | Bird; City browsing collection; Western Gull as the facts example; coastal habitat; varied diet including fish and small sea animals. Both existing fact statements remain supported. | Previous Medium label was an app editorial band, not a zoological classification. Journal label changed to Small to align with the existing duck/chicken journal convention. This is expressly a guide, NOT a scientifically defined cutoff. Seagull is removed from both matches and contrasts in all scored size questions. Adult Western Gull bill-to-tail length is 56-66 cm, overlapping Mallard's 50-65 cm; this comparison does not identify the app's generic white duck as a Mallard. |
| Pelican | Bird; Wild collection; Brown Pelican example; coast/estuaries; fish and pouch-draining facts. | Adult length 100-137 cm is recorded with its metric and source, not treated as standing height. Medium remains a broad journal label. It is no longer graded in size questions without defined cross-species band boundaries. |
| Crab | Crustacean, not insect or reptile; Wild collection; generic coastal/rocky-shore illustration; claws and molting facts. | No exact species is inferred from the cartoon. Diet examples apply to rocky-shore crabs, not every crab. Crab remains out of scored size questions. The food symbol no longer looks like a turtle shell; a shellfish symbol illustrates the example diet. |
| Owl | Bird; Wild collection; American Barn Owl facts example; small-mammal prey; hearing and facial-disc facts. | Owl remains out of size grading because the child-facing name is broad. Its food badge now shows a small-mammal illustration rather than the previous generic plant-filled bowl fallback. No hooting claim is added. |

Duck and Chicken are also removed from scored size matches AND contrasts: these generic cards do not define a species/breed and reviewed size boundary. Their journal labels and other learning roles are unchanged. Other existing size examples remain as the app's broad teaching convention; this release does not claim an exact length/mass-based ranking of all animals.

## Why exclusion is better than swapping an answer

Merely making Seagull Small in the answer key would repeat the same unsupported-cutoff problem. A bird's bill-to-tail length, standing height, wingspan and mass are different quantities. The new size strip teaches order using one fixed human reference, not a measured scale. The app uses only existing explicitly eligible examples in scored rounds and has a runtime guard as well as curated lists.

An unscored animal still unlocks, has a card, can be favorited, contributes to completion, and can appear in appropriate food, habitat and group activities. Exclusion does not erase progress.

## Learning-data corrections

- All four additions have explicit valid membership in broad bird, mammal, reptile and insect questions. The three birds are not mammals/reptiles/insects; Crab is not a bird/mammal/reptile/insect.
- Explicit negatives for the existing reviewed mammal-relative concepts now include all four additions. This is a closed baseline decision, not a default rule treating unknown custom data as false.
- Fish-food continues to include Seagull and Pelican. Coast-habitat continues to include Seagull, Pelican and Crab.
- The mammals cue depicts a baby fawn. Deer is therefore excluded from THAT answer board so the pictured teaching example cannot itself be tapped as an answer. Other discovered mammals remain eligible.
- Birds: feathers + eggs, explicitly explaining that eggs alone do not identify a bird.
- Mammals: mothers make milk for babies. The bottle is a symbol, not advice to feed wildlife or a claim about every adult's diet.
- Reptiles: scales with independent reptile examples. Egg artwork is supplementary in help and explicitly qualified: some reptiles lay eggs; others have live young. Scales alone are not the entire rule (fish can have scales).
- Answer-count slots reflect the number of matches on the current board. Every selection fills a neutral slot before grading; wrong guesses do not expose correctness via the count.
- Existing learning history is preserved. New results record appVersion and contentRevision so future review can distinguish old and new question definitions. Prior scores are not retrospectively recalculated.

## Sources consulted

The source titles/URLs identify the underlying factual material. The journal bands and interface decisions above are product decisions, clearly separated from that material. Cornell pages supplied indexed measurements; direct retrieval of some pages was blocked in this environment. No inaccessible paragraph is claimed to have been read.

- Cornell Lab, Western Gull identification: https://www.allaboutbirds.org/guide/Western_Gull/id
- Cornell Lab, Western Gull life history: https://www.allaboutbirds.org/guide/Western_Gull/lifehistory
- Cornell Lab, Mallard identification: https://www.allaboutbirds.org/guide/Mallard/id
- Cornell Lab, Brown Pelican identification: https://www.allaboutbirds.org/guide/Brown_Pelican/id
- Cornell Lab, Brown Pelican life history: https://www.allaboutbirds.org/guide/Brown_Pelican/lifehistory
- Cornell Lab, American Barn Owl identification/life history: https://www.allaboutbirds.org/guide/American_Barn_Owl/id and https://www.allaboutbirds.org/guide/American_Barn_Owl/lifehistory
- Missouri Department of Conservation, American Barn Owl: https://mdc.mo.gov/discover-nature/field-guide/american-barn-owl
- California Department of Fish and Wildlife, red rock crab: https://cdfwmarine.wordpress.com/2015/11/18/creature-feature-red-rock-crab/
- California Department of Fish and Wildlife, crab molting: https://wildlife.ca.gov/Fishing/Ocean/Dungeness-Crab
- Washington Department of Fish and Wildlife, shore-crab variation/molting: https://wdfw.wa.gov/fishing/basics/crab
- Australian Museum, mammals: https://australian.museum/learn/animals/mammals/
- Australian Museum, reptiles: https://australian.museum/learn/animals/reptiles/
- San Diego Zoo Wildlife Alliance, birds: https://animals.sandiegozoo.org/animals/birds
