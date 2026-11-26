# Unzip and commit v3.03 using GitHub's website

Use only this method for this package: **extracted root files + Pages main/root**.
This replaces the earlier suggestions to upload an intact ZIP or build a separate
public/ source tree. Do not combine those methods.

## 1. Extract locally

Unzip `Little_Explorer_v3.03_Unzip_and_Commit.zip` on your computer. Find the folder
containing `index.html`, `src`, `data`, `assets` and `icons`. Do not upload the ZIP,
a containing version folder, or a wrapper directory. No terminal/npm build is needed.

## 2. Prepare a branch

In `jmhm-intuit/little-explorer-animal-quest`, open the Code tab. From the branch
selector create `update-v3-03` from main. Put all three batches on that branch,
then merge only when every file is present. This avoids publishing half an update.

GitHub's browser upload limit is 100 files per upload. Folders count by the files
inside them. Each of the following groups is below the limit.

## 3. Three uploads from the same extracted folder

| Batch | Open THIS location on GitHub | Drag THESE local items |
|---|---|---|
| 1 - 92 files | Repository -> assets | Inside local assets/, select `animals` and `animal-stickers` together. Drag those two folders. |
| 2 - 83 files | Repository -> assets | Inside local assets/, select every OTHER folder and both default-explorer image files. Do NOT select animals or animal-stickers again. |
| 3 - fewer than 100 files | Repository top level | All remaining root files and folders EXCEPT `assets`. Include src, data, icons, public, tools, tests, docs, index.html, sw.js, build.json, manifest.webmanifest, release.json, README.md, this guide and launch files. |

For each batch choose Add file -> Upload files, check that you remain on
`update-v3-03`, and commit. In batches 1 and 2 the destination is already assets/,
so drag its CHILD folders, not another folder named assets. Never create assets/assets/.

Include `.nojekyll` in the last batch. On Mac, Command+Shift+Period reveals hidden
files. Alternatively use Add file -> Create new file at the repository root and
name it `.nojekyll`. It may contain a one-line comment. `_config.yml` is also
provided as a harmless fallback when browser uploads omit hidden files.

## 4. Inspect and merge

The root should include:

```
index.html
src/app.js
src/v3-learning.js
src/v3-ui.js
src/v3.css
data/animals.json
data/learning-content.json
assets/
icons/
manifest.webmanifest
sw.js
build.json
public/index.html  # only a compatibility redirect
```

Open root build.json on GitHub: its version must be `v3.03`.
The filenames must not contain a downloaded suffix such as `(1)`.
Create a pull request from update-v3-03 into main, then merge the completed update.

## 5. GitHub Pages settings

Settings -> Pages -> Build and deployment:

- Source: **Deploy from a branch**
- Branch: **main**
- Folder: **/(root)**

Save. Open the Pages deployment in Actions to check its result, then use the
website address shown in Pages settings. No custom domain change is needed.

The uploaded repository snapshot did NOT contain a custom deployment workflow.
If you added one afterward from the earlier ZIP-upload instructions, disable that
custom workflow (for example `.github/workflows/deploy-pages.yml`) so it cannot
publish a stale archive or different folder. Do not disable GitHub's normal
Pages build and deployment workflow.

The old `animal-quest-app.zip`, if uploaded earlier, is not used by this method.
It can be deleted from the repository for clarity; the new app does not load it.
Do not delete personal data from your browser.

## 6. Check the app, not just the repository

- Open the SAME website address and use the SAME browser profile as before.
- Confirm the footer says v3.03 and Updated 2026-11-26.
- Check an existing discovery and its photo, then test Picture/Reading mode.
- Use Grown-up Area -> Settings -> Full backup; store the file privately.
- Let the app finish downloading offline files, then test airplane mode.

Installed v2.03 can still display cached code during the first update. Open the
site online so its browser can download the new worker. Then close ALL app windows
and browser tabs for this site and reopen it. Reloading one still-open tab may
leave the old worker active. From Version 3 onward a Save & update banner can also
activate a downloaded update. Do not clear browser storage or change the website
address just to get the new code.

No app upload or Pages settings change has been performed for you. Native device
storage, installation, camera and offline behavior still require phone testing.

## Sources for GitHub UI and upload limits

Verified 2026-11-26:
- https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site
