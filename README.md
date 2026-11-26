# Little Explorer: Animal Quest v3.04

Discover real animals. Unlock your animal journal.

## This is the complete editable application

This release extends the supplied v3.03 source. It is a prebuilt, dependency-free,
root-level static web app for the existing GitHub Pages site. No npm build is needed.
The 46 existing animal IDs and the original IndexedDB database/store/key are retained.

### New in v3.04

- 49 animals: Seagull (City), Pelican (Wild), Crab (Wild), all initially locked.
- Approved cartoon artwork, cut cleanly from the approved sheet. The boy has blond
  hair/blue-green eyes; the girl has brown hair/brown eyes. No new mascot replaces them.
- One Play action; Next opens another question directly. Optional topic selection.
- Four or six choices when suitable discoveries permit; three-choice fallback.
- Five broad size bands, with the same explorer reference within each comparison.
- Teaching examples are never in the current answer board. Examples can be unseen
  without unlocking a journal card. Scored choices use discovered animals only.
- Two attempts on the same screen. Selected correct answers stay green. Missed
  answers stay hidden on attempt one. Changed selections are required before retry.
- Picture/Reading mode retains the current question and selections.
- Large saved photo with an enlarge action and aspect-ratio-preserving rendering.
- First photo: existing animal confirmation -> immediate save, no extra photo step.
- Repeat photo: choose Current or New, then confirm. Cancel changes nothing.
- Failed saves restore the previous image/count. A mystery reveal is consumed only
  after successful saving. The retained photo date is separate from encounter date.
- Favorites, companion, parent tools, full backup/restore and offline PWA support remain.

## Run locally

Use `python3 start-local.py` or the existing Mac/Windows launcher.
Use the same host and port as your existing local installation to access that journal.
The application is at `index.html` in the repository root, NOT a second app in public/.

## Deploy to the existing repository

Use the separately supplied quiet helper, run through **bash** (no chmod needed):

```bash
cd little-explorer-animal-quest
bash deploy-little-explorer-v3.04.sh little-explorer-v3.04-deploy.zip
```

This command commits and pushes; it never force-pushes, clears site data, or uses
`git add .`. Run with `--dry-run` first to validate without copying/committing/pushing.
Keep both downloaded files in the local repository folder. Do not unzip the ZIP for
this scripted method. It verifies and extracts the archive locally.

Alternative: unzip and commit the contents directly at the repository root.
Do not combine the two methods. Preserve .git and unrelated repository files.

GitHub Pages must already publish **main / (root)** for this package. The script does
not change Pages settings. A successful push is NOT confirmation of a successful
Pages deployment. Existing custom workflows that publish another folder need review.

## Preserve your journal

Make a full backup in Parent Settings before updating; keep it private and outside GitHub.
Keep the existing public URL and browser profile. Do not uninstall or clear site data.
Open online to download the update; use Check for updates / Save & update, or close
all old app windows and reopen. Confirm v3.04 in the footer. Real-device update tests
are still required. A v3.03 backup without the new cards remains valid in this release.

## Size and educational scope

These are deliberately broad, illustrative journal groups, NOT scientific size classes
or exact measurements. The child artwork and neutral shapes are schematic. Generic or
highly variable cards are excluded from scored size questions. See docs/CONTENT-v3.04.md.
The app does not infer that sharing a size, diet, or habitat means biological relatedness.
Guided answers and independent answers remain separate observations, not proof of mastery.
All earlier facts are retained except the new material documented in the content notes.

## Source structure

- src/app.js: discovery data, parent tools, routing, legacy-compatible persistence.
- src/v3-learning.js: current learning engine and interface.
- src/v3-ui.js: home, journal, cards, favorites, backups.
- src/photo-review.js: conditional photo choice, transactional save and reveal handling.
- src/v304.css: current quiz, person-reference size cues and photo layout.
- data/animals.json: 49 animals, 98 fact entries, new aliases and size eligibility.
- data/learning-content.json: 27 current concepts; 3 retired labels retained for history.
- assets/v304/characters/: approved transparent explorer cutouts.
- assets/animals/Coastal/: three new animal illustrations.
- artwork-source/v3.04/: five transparent PNG masters (not cached by the app).
- tools/build_site.py: regenerates embedded data and versioned offline manifest.
- tests/: reproducible checks; simulated and native-origin tests are clearly distinguished.

## Testing and limitations

See docs/TEST-REPORT-v3.04.md. The build is tested in isolated Chromium with a simulated
store. This environment blocks browser URL navigation, so native IndexedDB, physical
camera, installation/reinstallation and installed-app updates have not been tested here.
Synthetic test discoveries are only in temporary test fixtures, never in the release.
No new app has been pushed, deployed, or submitted to Google Play on your behalf.
