# v3.04 content and asset notes

## Added cards

- Seagull: City; Bird; representative Western Gull. Fish and small sea animals;
  coast/shore. Two facts about coastal foods and walking/swimming/flying foraging.
- Pelican: Wild; Bird; representative Brown Pelican. Fish; coast/estuary. Two facts
  about scooping fish with the pouch and draining water before swallowing.
- Crab: Wild; Crustacean; generic illustrative shore/rock crab, NOT a species-ID guide.
  Two facts about using claws for food and shedding the old exoskeleton to grow.

Category is a journal navigation group, not taxonomy or a claim of exclusive habitat.
Coastal habitat data is kept separate. Crab is not treated as an insect. The friendly
cartoons are collectible illustrations, not anatomical diagrams for leg-count tests.

Sources consulted for the NEW fact entries (existing 46 cards were not comprehensively
fact-checked again for this release):

- Cornell Lab of Ornithology, Western Gull life history:
  https://www.allaboutbirds.org/guide/Western_Gull/lifehistory
- Cornell Lab of Ornithology, Brown Pelican life history:
  https://www.allaboutbirds.org/guide/Brown_pelican/lifehistory
- California Department of Fish and Wildlife, Red Rock Crab:
  https://cdfwmarine.wordpress.com/2015/11/18/creature-feature-red-rock-crab/
- Washington Sea Grant, Crab Team, Molt versus dead crab:
  https://wsgcrabteam.uw.edu/protocol-in-focus-is-it-a-molt-or-a-dead-crab/

These sources are references for authoring, not runtime network dependencies.

## Size learning

Five app-defined bands are used: Tiny, Small, Medium, Big, Huge. They describe broad
adult examples. They do not encode exact length, height, weight, or scientific ranks.
The person illustration stays the same apparent height within a comparison; alternating
boy/girl guides do not represent two different measuring standards. The diagram is
schematic and should be tested with the family for understanding before larger rollout.

Learning exclusions are explicit in each animal's sizeLearning.eligible field. Generic
Dog, Turtle, Goldfish, Monkey, Penguin, Small Lizard, Frog and other variable/uncertain
entries are not silently scored as examples. Crab's broad species coverage also keeps
it out of strict size questions. Journal labels remain available as rough descriptions.

Questions contrast neighboring size groups. No cat/rabbit discovery is required.
A representative example is reserved outside ALL current options; if no animal example
can be reserved without breaking the answer board, the concept illustration is used
rather than leaking an answer. Seeing an unseen example never creates a discovery.
A visible hint records supported practice, not independent knowledge.

## Approved artwork

Source: transparent_background_png_illustration_sheet_fiv.png, user approved in chat.
Five assets cut: seagull, pelican, crab, explorer-boy, explorer-girl.
Only faint, disconnected alpha residue was removed. Internal watercolor texture and
approved hair/eye colors were preserved. Masters have transparent outer borders.
PNG masters are outside runtime cache; optimized transparent WebP files are bundled.
The size stones are live CSS, preserving relative geometry rather than autoscaling
five separate images to identical dimensions. No additional artist interpretation or
new mascot was introduced.
