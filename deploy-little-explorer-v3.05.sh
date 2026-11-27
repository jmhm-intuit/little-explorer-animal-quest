#!/usr/bin/env bash
# Little Explorer: Animal Quest - v3.05 deployment helper.
# Run from your existing jmhm-intuit/little-explorer-animal-quest clone.
# Requires Git and Python 3.10+. Node.js is optional for JS syntax validation.
# Default: validate, copy only release files, commit, and push main to origin.
# Does not change GitHub Pages settings or clear browser/app data.
set -euo pipefail

if ! command -v python3 >/dev/null 2>&1; then
  printf '%s\n' 'ERROR: Python 3.10+ is required (command: python3).' >&2
  exit 1
fi
if ! command -v git >/dev/null 2>&1; then
  printf '%s\n' 'ERROR: Git must be installed and your repository already cloned.' >&2
  exit 1
fi

python3 - "$@" <<'PY'
import argparse
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import stat
import subprocess
import sys
import tempfile
from datetime import datetime, timezone

LOG_PATH = Path(tempfile.gettempdir()) / "little-explorer-v3.05-deploy.log"
LOG_PATH.write_text("Little Explorer v3.05 deployment log\n")
from urllib.parse import urlsplit
import zipfile

VERSION = 'v3.05'
EXPECTED_REPO = 'jmhm-intuit/little-explorer-animal-quest'
EXPECTED_ZIP_SHA256 = 'b8342cc86521710e1e88d6370ecbcfe0e68905534a333d127720e044f5304bd0'
COMMIT_MESSAGE = 'Deploy Little Explorer: Animal Quest v3.05'

class DeployError(Exception):
    pass


def fail(message):
    raise DeployError(message)


def log(message):
    with LOG_PATH.open('a') as stream:
        stream.write(str(message) + '\n')


def say(message):
    log(message)
    if message.startswith(('1/4', '2/4', '3/4', '4/4', 'DRY RUN COMPLETE',
                           'SUCCESS:', 'Created local deployment', 'The v3.05 release is already')):
        print(message, flush=True)


def run(args, cwd=None, capture=False):
    env = os.environ.copy()
    env.update(GIT_LITERAL_PATHSPECS='1', GIT_PAGER='cat', PAGER='cat',
               GIT_TERMINAL_PROMPT='0', GIT_EDITOR='true', GIT_SEQUENCE_EDITOR='true')
    env.setdefault('GIT_SSH_COMMAND', 'ssh -oBatchMode=yes -oConnectTimeout=15')
    log('$ ' + ' '.join(map(str, args)))
    try:
        result = subprocess.run(args, cwd=cwd, env=env, text=True,
                                stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                                timeout=180)
    except subprocess.TimeoutExpired:
        fail('Command timed out; no force-push/reset was attempted. See ' + str(LOG_PATH))
    log(result.stdout); log(result.stderr)
    if result.returncode:
        detail = result.stderr.strip().splitlines()[-1:] or result.stdout.strip().splitlines()[-1:]
        fail('Command failed: ' + ' '.join(map(str, args)) +
             (' | ' + detail[0][:220] if detail else '') + '. Log: ' + str(LOG_PATH))
    return result.stdout.strip() if capture else ''


def git(repo, *args, capture=True):
    return run(['git', '--no-pager', *args], cwd=repo, capture=capture)


def matches_repo(value):
    if value.startswith('git@github.com:'):
        path = value.split(':', 1)[1]
    else:
        u = urlsplit(value)
        if u.scheme not in ('https', 'ssh') or u.hostname != 'github.com':
            return False
        path = u.path.lstrip('/')
    path = path.rstrip('/')
    if path.endswith('.git'):
        path = path[:-4]
    return path.casefold() == EXPECTED_REPO.casefold()


def ensure_clean(repo):
    dirty = git(repo, 'status', '--porcelain', '--untracked-files=no')
    if dirty:
        say(dirty)
        fail('Tracked files have uncommitted/staged changes. Commit or safely stash '
             'your work yourself, then rerun. Nothing will be reset automatically.')
    for marker in ('MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'rebase-merge', 'rebase-apply'):
        p = Path(git(repo, 'rev-parse', '--git-path', marker))
        if not p.is_absolute():
            p = repo / p
        if p.exists():
            fail('Finish the existing Git operation before deploying: ' + marker)


def check_workflows(repo, allowed):
    workflows = repo / '.github/workflows'
    conflicts = []
    if workflows.is_dir():
        for p in sorted(workflows.iterdir()):
            if p.suffix.lower() not in ('.yml', '.yaml') or not p.is_file():
                continue
            text = p.read_text(encoding='utf-8', errors='replace').lower()
            if any(term in text for term in ('actions/deploy-pages',
                                             'peaceiris/actions-gh-pages',
                                             'jamesives/github-pages-deploy-action')):
                conflicts.append(str(p.relative_to(repo)))
    if conflicts:
        say('Existing custom Pages deployment workflow(s): ' + ', '.join(conflicts))
        if not allowed:
            fail('This package publishes main / (root), not public/ or an old ZIP. '
                 'Review/disable conflicting custom workflows in GitHub first. '
                 'After confirming they cannot publish a different app, rerun with '
                 '--allow-pages-workflow. This script will not edit or delete workflows.')
        say('Continuing with custom workflows preserved, as explicitly requested.')


def unpack_verified(archive, dest):
    actual = hashlib.sha256(archive.read_bytes()).hexdigest()
    if actual != EXPECTED_ZIP_SHA256:
        fail('ZIP checksum mismatch. Use little-explorer-v3.05-deploy.zip '
             '(or the identical Little_Explorer_v3.05_Unzip_and_Commit.zip). '
             'Do not use a different app/version or a ZIP you recompressed.')
    files = []
    seen = set()
    with zipfile.ZipFile(archive) as z:
        for item in z.infolist():
            if item.is_dir():
                continue
            name = item.filename
            path = PurePosixPath(name)
            if (path.is_absolute() or '..' in path.parts or '\\' in name
                    or not path.parts or path.parts[0] in ('.git', '.github')
                    or ':' in name or any(ord(c) < 32 for c in name)):
                fail('Unsafe or protected path in ZIP: ' + name)
            if name.casefold() in seen:
                fail('Duplicate/case-conflicting ZIP path: ' + name)
            seen.add(name.casefold())
            mode = item.external_attr >> 16
            if stat.S_ISLNK(mode):
                fail('ZIP symlinks are not allowed: ' + name)
            target = dest.joinpath(*path.parts)
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(z.read(item))
            os.chmod(target, 0o755 if name.endswith(('.sh', '.command')) else 0o644)
            files.append(name)
    required = ['index.html', 'build.json', 'release.json', 'src/app.js',
                'src/v3-ui.js', 'src/v3-learning.js', 'data/animals.json',
                'sw.js', '.nojekyll', 'SHA256SUMS.txt', 'tools/validate_release.py']
    for name in required:
        if name not in files:
            fail('Required release file missing: ' + name)
    build = json.loads((dest / 'build.json').read_text(encoding='utf-8'))
    release = json.loads((dest / 'release.json').read_text(encoding='utf-8'))
    if build.get('version') != VERSION or release.get('version') != VERSION:
        fail('Wrong release version.')
    sums = {}
    for line in (dest / 'SHA256SUMS.txt').read_text(encoding='utf-8').splitlines():
        if not line.strip():
            continue
        expected, name = line.split('  ', 1)
        if name not in files or not re.fullmatch(r'[0-9a-f]{64}', expected):
            fail('Invalid checksum entry: ' + name)
        if hashlib.sha256((dest / name).read_bytes()).hexdigest() != expected:
            fail('File checksum mismatch: ' + name)
        sums[name] = expected
    if set(sums) != set(files) - {'SHA256SUMS.txt'}:
        fail('Release checksum inventory is incomplete.')
    say('Verified {} release files; version {}; build {}.'.format(
        len(files), build['version'], build['buildId']))
    return sorted(files)


def check_destinations(repo, files, stage):
    tracked = set(git(repo, 'ls-files', '-z').split('\0'))
    changed = []
    for name in files:
        dest = repo / name
        current = repo
        for part in PurePosixPath(name).parts:
            current = current / part
            if current.is_symlink():
                fail('Refusing to write through a symlink: ' + str(current))
            if current != dest and current.exists() and not current.is_dir():
                fail('A parent directory is blocked by a file: ' + str(current))
        if dest.exists():
            if not dest.is_file():
                fail('Expected a file at: ' + str(dest))
            same = dest.read_bytes() == (stage / name).read_bytes()
            if name not in tracked and not same:
                fail('An untracked file would be overwritten: ' + name +
                     '. Move it outside the repository before retrying.')
            if not same or name not in tracked:
                changed.append(name)
        else:
            changed.append(name)
    return changed


def main():
    parser = argparse.ArgumentParser(description=
        'Validate and deploy the prebuilt Little Explorer v3.05 release to origin/main.')
    parser.add_argument('zip_file', help='Path to little-explorer-v3.05-deploy.zip')
    parser.add_argument('--dry-run', action='store_true',
                        help='Validate and show changes; do not copy, commit, or push')
    parser.add_argument('--no-push', action='store_true',
                        help='Copy and commit locally, but do not push')
    parser.add_argument('--allow-pages-workflow', action='store_true',
                        help='Continue after you have reviewed/disabled custom Pages workflows')
    args = parser.parse_args()
    if sys.version_info < (3, 10):
        fail('Use Python 3.10 or newer for the included validation tools.')
    archive = Path(args.zip_file).expanduser().resolve()
    if not archive.is_file():
        fail('ZIP not found: ' + str(archive))
    repo = Path(run(['git', 'rev-parse', '--show-toplevel'], capture=True)).resolve()
    if git(repo, 'branch', '--show-current') != 'main':
        fail('Switch to main first: git switch main')
    for options in [('remote', 'get-url', '--all', 'origin'),
                    ('remote', 'get-url', '--push', '--all', 'origin')]:
        urls = git(repo, *options).splitlines()
        if not urls or not all(matches_repo(url) for url in urls):
            fail('The origin remote must point to github.com/' + EXPECTED_REPO +
                 '. No files were changed or pushed.')
    ensure_clean(repo)
    check_workflows(repo, args.allow_pages_workflow)
    git(repo, 'var', 'GIT_AUTHOR_IDENT')
    git(repo, 'var', 'GIT_COMMITTER_IDENT')
    say('1/4 Checking repository and origin/main...')
    git(repo, '-c', 'gc.auto=0', '-c', 'maintenance.auto=false', 'fetch', '--quiet', 'origin', 'main', capture=False)
    head = git(repo, 'rev-parse', 'HEAD')
    remote_head = git(repo, 'rev-parse', 'FETCH_HEAD')
    if head != remote_head:
        fail('Local main and origin/main differ. Inspect git status / git log and '
             'sync them first (git pull --rebase origin main). If you already have '
             'a deployment commit that failed to push, review it and run git push '
             'origin main. This script never force-pushes or publishes unrelated local commits.')
    say('Repository: ' + str(repo))
    say('Target: ' + EXPECTED_REPO + ' / main / root')
    say('This updates code only; it does not change Pages settings or erase browser data.')
    with tempfile.TemporaryDirectory(prefix='little-explorer-v305-') as tmp:
        stage = Path(tmp) / 'release'
        stage.mkdir()
        files = unpack_verified(archive, stage)
        say('2/4 Validating package, code and artwork...')
        run([sys.executable, str(stage / 'tools/validate_release.py'), '--site', '.'], cwd=stage)
        ensure_clean(repo)
        changed = check_destinations(repo, files, stage)
        say('3/4 {} application paths ready to update.'.format(len(changed)))
        if args.dry_run:
            for name in changed:
                log('  ' + name)
            say('DRY RUN COMPLETE: no checkout files copied, no commit, no push.')
            return
        if not changed:
            say('The v3.05 release is already present and synchronized. No commit or push needed.')
            return
        backup = 'backup/before-v3.05-' + datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')
        git(repo, 'branch', backup, head)
        say('Local safety branch created: ' + backup + ' (not pushed)')
        for name in files:
            src = stage / name
            dest = repo / name
            dest.parent.mkdir(parents=True, exist_ok=True)
            if not dest.exists() or dest.read_bytes() != src.read_bytes():
                shutil.copyfile(src, dest)
        # Verify copied bytes before staging or committing anything.
        for name in files:
            if (repo / name).read_bytes() != (stage / name).read_bytes():
                fail('Copy verification failed: ' + name)
        # Only known release paths are staged. Never use `git add .` or git clean.
        for offset in range(0, len(files), 50):
            git(repo, 'add', '-f', '--', *files[offset:offset + 50], capture=False)
        staged = set(git(repo, 'diff', '--cached', '--name-only', '-z').split('\0')) - {''}
        if not staged <= set(files):
            fail('Unexpected staged files detected; inspect git status before committing.')
        git(repo, 'diff', '--cached', '--stat', capture=False)
        git(repo, '-c', 'gc.auto=0', '-c', 'maintenance.auto=false', 'commit', '-m', COMMIT_MESSAGE, capture=False)
        sha = git(repo, 'rev-parse', '--short', 'HEAD')
        if args.no_push:
            say('Created local deployment commit ' + sha + '. Nothing was pushed.')
            say('After review, publish with: git push origin main')
            return
        say('4/4 Pushing release commit ' + sha + '...')
        try:
            git(repo, '-c', 'pack.window=0', '-c', 'pack.compression=1', 'push', 'origin', 'main', capture=False)
        except DeployError:
            say('The deployment commit is saved locally. Do not force-push.')
            say('Resolve authentication/branch protection or inspect remote changes, then retry git push origin main.')
            raise
        say('SUCCESS: v3.05 pushed. Check the GitHub Pages deployment, then the app footer.')
        say('GitHub: Settings > Pages > Deploy from a branch > main > /(root).')
        say('Check the Pages deployment in Actions; a Git push is not proof the website is live.')
        say('Preserve the same site address/browser profile. Do not clear site data.')
        say('Local safety branch: ' + backup)


try:
    main()
except (DeployError, OSError, ValueError, zipfile.BadZipFile) as exc:
    print('\nERROR: ' + str(exc), file=sys.stderr)
    print('Details: ' + str(LOG_PATH), file=sys.stderr)
    print('No automatic reset, deletion of unrelated files, or force-push was performed. '
          'Inspect git status before retrying.', file=sys.stderr)
    sys.exit(1)
except KeyboardInterrupt:
    print('\nInterrupted. Inspect git status; no automatic reset was performed.', file=sys.stderr)
    sys.exit(130)
PY
