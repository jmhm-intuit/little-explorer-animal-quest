# One deployment method at a time

Recommended: save the ZIP and the separately supplied deploy-little-explorer-v3.04.sh
inside your existing little-explorer-animal-quest clone. Keep the ZIP compressed.

```bash
bash deploy-little-explorer-v3.04.sh little-explorer-v3.04-deploy.zip
```

No chmod is needed. The script verifies the archive, checks a clean main branch,
validates code, creates a safety branch, copies only release files, commits and pushes.
Terminal output is limited to short progress messages. Details go to the log location
printed on failure. It never opens less/Vim, stages untracked personal files, resets
work, or force-pushes. Missing authentication produces a clear error rather than a
hidden password prompt. --dry-run checks without copying/committing/pushing.

Alternative manual method: unzip, copy the CONTENTS to the repository root, then
commit and push with your chosen Git client. Do not run the clean-worktree deployment
helper after manually copying uncommitted application files.

For GitHub's browser uploader, preserve folder paths and split into uploads of at most
100 files, using a temporary branch until everything is present. The app entry point
is root/index.html, not a version subfolder or public/index.html. The legacy public/
entry redirects to the root app. Keep existing repository configuration and .git.

Pages settings for this prebuilt website: Deploy from a branch -> main -> /(root).
Review conflicting older custom Pages workflows. Verify the deployment and footer;
code being pushed does not prove the website has updated. Do not clear browser storage.
