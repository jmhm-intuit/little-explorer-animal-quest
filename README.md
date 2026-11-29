# Little Explorer: Animal Quest - v4.01

Discover real animals. Unlock your animal journal.

**Complete, already-built HTML/CSS/JavaScript PWA.** This release adds local bug reports, privacy controls and a parent PIN. The 50-animal collection, quiz, photos and parental play limits remain. No npm production dependencies, accounts, ads or automatic telemetry were added.

**Stage: web privacy preparation, not Google Play publication.** There is no Android APK/AAB in this archive. The public/offline privacy notice is clearly pre-release, and email reporting stays disabled until the owner supplies verified contact and retention details. Copy and save-report features work without a server.

## Run locally

```
python3 start-local.py
```

Use localhost or your normal HTTPS website. Do not double-click index.html to test PIN security or install behavior: WebCrypto and clipboard features require a supported secure context. No journal data is automatically sent by this app.

## Deploy

See `UPLOAD-GUIDE.md` and `docs/DEPLOY-v4.01.md`. Use the exact supplied deployment ZIP and matching external script; keep the ZIP compressed. It commits/pushes only release files, never personal backups. Keep the existing origin/browser profile. Export a private full backup before updating; do not clear site data.

## First parent setup

Home -> Parent Area -> existing grown-up check -> Parent PIN. Choose six digits and retain the recovery key outside the app. After setup, PIN replaces arithmetic access. Exports, restores, report sharing and destructive tools require a configured PIN. PIN/recovery hashes and report drafts are not included in journal backups. The PIN is a local safeguard, not encryption or legal consent verification.

## Sources and main files

- `index.html`, `src/`, `data/`, `assets/`, `icons/`: real editable application.
- `src/support-model.js`: report allowlist/serialization, no transport.
- `src/parent-security.js`: local PIN and recovery logic.
- `src/privacy-controls.js`: report form, preview, privacy tools and erasure.
- `data/publisher-config.json`: owner inputs, deliberately incomplete.
- `privacy.html`: standalone policy draft; in-app copy is bundled.
- `tools/build_site.py`: refresh generated content/cache files.
- `tools/check_publishing.py`: outstanding release prerequisites.
- `tests/`: reproducible tests and an optional real-origin test for machines allowing local browser navigation.

## Developer checks

```
bash tools/test_release.sh
# On a normal development machine after installing Playwright dependencies:
RUN_NATIVE_BROWSER_TESTS=1 bash tools/test_release.sh
```

See `docs/TEST-v4.01.md` for measured results and limitations. Historical version-specific tests and docs remain as history; some old tests assert former UI/version details.

**Never commit journal exports, children's pictures, PINs, recovery keys or signing credentials.** The `public/` entry is only a redirect; the live application is at repository root.
