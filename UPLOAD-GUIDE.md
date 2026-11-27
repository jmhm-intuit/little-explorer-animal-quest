# Deploy Little Explorer v3.06

## Use only two downloads

- `little-explorer-v3.06-deploy.zip` - complete prebuilt code, data and all artwork.
- `deploy-little-explorer-v3.06.sh` - quiet deployment helper.

No separate artwork ZIP is required. Keep the app ZIP compressed when using the helper.

## The Codespaces workflow that worked for your earlier releases

1. Make a Full backup in the current app's Parent Settings; keep it outside GitHub.
2. Upload the two files above to the root of `jmhm-intuit/little-explorer-animal-quest` on branch `main` using GitHub's browser uploader. Preserve their names; a browser may add `(1)` to repeated downloads.
3. In your Codespaces terminal, paste this ONE command:

```bash
cd /workspaces/little-explorer-animal-quest && git pull --rebase --quiet origin main && bash deploy-little-explorer-v3.06.sh little-explorer-v3.06-deploy.zip
```

The pull brings the committed upload into Codespaces. The helper validates checksums/code, creates a local safety branch, copies the release files, makes a commit and pushes to origin/main. It does not change Pages settings, create a Google Play release, clear browser storage, or delete unrelated files. No `chmod` or Git pager is needed.

Optional: append `--dry-run` to validate without copying application files, committing or pushing. Do not run both manual extraction/copying and scripted deployment against an uncommitted working tree.

## After the script says SUCCESS

Check GitHub Actions for a successful Pages deployment. The existing working Pages configuration should remain `main` / `/(root)`. Open the same app URL online. Use Parent Settings -> Check for updates / Save & update, or close all old app windows and reopen. Confirm `v3.06` and `Updated 2026-11-27` in the footer.

Do not uninstall the app or clear site data to update. Keeping the same origin preserves access to the existing local journal. Metadata-only backups do not include photographs; use Full backup.

## Errors: do not reset or delete blindly

- Missing script/ZIP: if the files are visible in GitHub but not Codespaces, the pull step has not brought them into the local workspace, or they were uploaded under different names.
- Tracked uncommitted changes: stop and inspect them. The helper will not reset your work. Run through `bash`, not `chmod +x`, to avoid permission-only modifications.
- Local/remote commits differ: sync/review first. No force-push is performed.
- Existing custom Pages workflow: the helper stops rather than let a competing workflow deploy an older ZIP/public folder. Review the workflow; do not remove unrelated automation blindly.
- No terminal progress: detailed output is in `/tmp/little-explorer-v3.06-deploy.log`; the helper itself prints only a few progress lines.

The versioned helper accepts only the exact supplied release archive. Do not recompress the ZIP or mix a helper from a different release.
