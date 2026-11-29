# Deploy Little Explorer v3.08

Only these two supplied files are needed:

- `little-explorer-v3.08-deploy.zip` (complete application, kept compressed)
- `deploy-little-explorer-v3.08.sh`

No separate artwork ZIP, extra package installation, or chmod is needed. This
release reuses the approved art. The 50 animal IDs and database keys are retained.

## Before updating

Make a Full backup in the app's Parent Area. Store it privately, not in GitHub.
Continue using the same deployed address and browser profile. Do not clear site
data or uninstall to force an update.

## The workflow that worked in your Codespace

1. Upload both named files to the top level of the GitHub repository and commit
   them to main. A browser download is not automatically in Codespaces.
2. Run this command in the Codespace terminal:

```bash
cd /workspaces/little-explorer-animal-quest && git pull --rebase --quiet origin main && bash deploy-little-explorer-v3.08.sh little-explorer-v3.08-deploy.zip
```

The command changes app files, creates a commit, and pushes it. It does not set
GitHub Pages settings, send email, publish to Google Play, or alter browser data.
The helper prints four short progress lines and writes detail to a temp log.
It stops on tracked uncommitted changes, conflicting deploy workflows, a wrong
ZIP/checksum, wrong branch/repository, or unsynchronized main. Do not force past
such a check. It creates a local safety branch before copying release files.

For a check without copying/committing/pushing:

```bash
bash deploy-little-explorer-v3.08.sh little-explorer-v3.08-deploy.zip --dry-run
```

Use GitHub Pages > Deploy from a branch > main > /(root), as for your existing
root-level releases. After push, check the Pages workflow and the app's footer.
A successful Git push does not by itself prove a successful Pages publication.

## Set up the new feature

Home > For the grown-ups > Quiz play length > pass the existing parent check.
Enable the limit, choose the number, and Save play settings. Limits are OFF until
you enable them. 10 is suggested; 1-200 completed questions are supported.

Once a cap is reached, children see 'Time to keep exploring!' rather than another
quiz. Parents can use +5, +10, Remove cap, or Start a fresh adventure. Changes use
the same grown-up check and are saved locally. There is no automatic daily reset.

## Device acceptance checklist

- Finish a two-attempt question: count increases once.
- Reach a small test cap; confirm journal/camera remain usable and Play stays paused.
- Close/reopen the app offline; confirm the saved cap and count persist.
- Pass the adult check and add 5 questions; confirm exactly 5 remain.
- Change topics, return Home and resume; confirm these actions do not reset the cap.
- Remove the cap; confirm unlimited questions return without losing discoveries.
- Start fresh; confirm bonus questions/count reset but photos/history remain.
- Export/restore a full backup in a separate test browser profile.
- Check camera, pending mystery reveal, and existing journal photos after updating.

Existing native-storage/offline tests could not run in this environment due to
browser local-navigation restrictions. Physical Pixel/iPhone validation remains.
These controls are a local family routine, not a device-wide or tamper-proof lock.
