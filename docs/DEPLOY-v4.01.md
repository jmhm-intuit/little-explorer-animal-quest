# Deploy Little Explorer v4.01

Needed: `little-explorer-v4.01-deploy.zip` and `deploy-little-explorer-v4.01.sh`.

Before update, make a Full backup from the existing app. Store it privately, never in the repository. All artwork is included in the ZIP; keep it compressed.

Upload both named files to your repository root and commit to main. Then in Codespaces:

```bash
cd /workspaces/little-explorer-animal-quest && git pull --rebase --quiet origin main && bash deploy-little-explorer-v4.01.sh little-explorer-v4.01-deploy.zip
```

This copies release files, creates a commit and pushes to origin/main. It does not configure Google Play or install an Android package. No chmod is needed. It prints compact progress and records detail in a temporary log. It never force-pushes, resets uncommitted changes or uses git add .

Optional validation without copying/committing/pushing:

```bash
bash deploy-little-explorer-v4.01.sh little-explorer-v4.01-deploy.zip --dry-run
```

GitHub Pages remains Deploy from a branch -> main -> /(root). Confirm its Actions run succeeds and the footer reads v4.01. Keep the same origin and browser profile. Do not clear site data or uninstall to force an update.

## After updating

- Configure the new parent PIN and keep the recovery key privately. Once configured, it replaces arithmetic access. The recovery key is not part of journal backups.
- Home -> Feedback & help -> adult check. Try a problem report, preview, copy and local draft. Nothing auto-sends. Email is intentionally disabled until owner support settings are supplied.
- Read Privacy & data without entering a PIN. `privacy.html` is available as a standalone page after deployment and is cached for offline access.
- Test complete erasure ONLY in a separate disposable test browser/device journal. It deletes private journal data, PIN, drafts and migration copies; it cannot erase exported files or sent messages. Close other windows first.

## Still needed before publication

Dedicated verified support address; publisher identity; enforceable support retention; final privacy review; Android packaging/permission/backup/network checks; real-device validation and Play declarations. No compliance or approval claim is made by this preparation release.
