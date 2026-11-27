# v3.06 asset inventory and usage

No baseline animal artwork was replaced. Existing explorer hair/eye colors and outfits are preserved by reusing the approved v3.04 character files.

## New local artwork

| File in assets/v306 | Use | Note |
| --- | --- | --- |
| feeding-bowl.webp | Food prompt and animal-card food examples | Empty bowl layered with an existing food illustration; nectar remains a flower/drink. |
| mammal-babies-milk.webp | Mammal-group cue | Baby fawn beside a bottle, explicitly described as mother's milk for babies. Deer cannot appear on this question's answer board. |
| bird-feather-eggs.webp | Bird-group cue | Feather AND eggs; not eggs alone. |
| reptile-scales-egg.webp | Reptile help/explanation | Not the primary classification icon. Only used with the some-lay-eggs qualification. |
| food-shellfish.webp | New additions' small-sea-animal food example | Lightweight transparent clam illustration; avoids the prior turtle-shell symbol. Original SVG is included for editing. |

The first four assets are generated watercolor art, cut and normalized from the supplied review sheet, with true alpha transparency. The shellfish icon is an original compact vector illustration rasterized to WebP; its editable SVG and PNG are included. Transparent margins are verified; detached tiny speckles removed; internal watercolor shading preserved. No font files or remote art services are required.

Production: lossless WebP. Editable PNG originals: artwork-source/v3.06. The review preview uses a cream panel; that panel is not part of production cutouts.

## Size overview

The five size shapes and target outline are CSS, alongside one existing approved explorer image. This is one reusable composition with five target states, not five separately rendered diagrams. All five labels remain visible. The tiny inset is connected to the tiny object. The highlight denotes the requested group. It does not encode exact centimeters, standing height, or mass.

## UI states

Question marks, selection markers, correct/incorrect symbols and overflow warning are live interface elements, not baked into images. Before checking, both correct and incorrect picks are blue/neutral. An expected-count cue must never expose individual correctness.
