# v4.01 deployment

Use the exact `little-explorer-v4.01-deploy.zip` and `deploy-little-explorer-v4.01.sh` supplied with this release. No artwork upload is required.

1. Make a Full backup from the existing app and keep it outside GitHub.
2. Upload the two files to the repository root and commit them to main as with prior releases.
3. In Codespaces run the single command in `docs/DEPLOY-v4.01.md`.

The script unpacks and publishes the application source; uploading the ZIP alone does not update the website. Do not run chmod. Do not manually unzip into public/. GitHub Pages remains main / (root). The script stops rather than discard tracked uncommitted changes.

This is a WEB application release, not an Android store upload. The policy/contact configuration is incomplete by design until the owner supplies it. Do not submit the draft notice as a finished Play policy.
