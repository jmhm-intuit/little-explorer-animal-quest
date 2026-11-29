# v3.07 upload and deploy

Use the same script method that worked for v3.06. Do not upload an artwork-only ZIP.

1. Export a Full backup from the existing Parent Area and keep it private.
2. Upload the two supplied release files to the existing repository root: `little-explorer-v3.07-deploy.zip` and `deploy-little-explorer-v3.07.sh`.
3. Commit that upload on GitHub; Codespaces is a separate checkout and must pull it.
4. In Codespaces run:

```bash
cd /workspaces/little-explorer-animal-quest && git pull --rebase --quiet origin main && bash deploy-little-explorer-v3.07.sh little-explorer-v3.07-deploy.zip
```

The command creates a release commit and pushes it. No chmod, manual unzip or extra build. It stops rather than discarding local edits. If it reports a conflict or dirty files, do not use reset/clean as a shortcut.

5. Check the Pages run in GitHub Actions and then the website footer. Keep Settings > Pages using main / root. Do not enable an older archive/public-folder workflow.
6. Open the existing app online to fetch the update; use Check for updates / Save & update when offered. Close old app windows/tabs and reopen. Do not clear data or uninstall.

Download alone and uploading the ZIP alone do not deploy the app. The deployment script must execute successfully. A successful push is not the same as successful Pages publication.

Troubleshooting: filenames must match exactly (no '(1)' suffix). Both must exist in the Codespace repository after the pull. Detailed helper output goes to `/tmp/little-explorer-v3.07-deploy.log`. If the push fails, the local commit is retained; inspect the error before retrying. No force-push is performed.
