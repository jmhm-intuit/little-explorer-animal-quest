#!/usr/bin/env python3
"""Refresh root-level PWA files. This release is already built; this is optional developer tooling."""
from pathlib import Path
import argparse, hashlib, json, re, shutil
ROOT=Path(__file__).resolve().parents[1]
RUNTIME_DIRS=('src','data','assets','icons')
ROOT_FILES=('index.html','manifest.webmanifest','privacy.html')
GENERATED={'sw.js','src/app-build.js','build.json'}
def runtime_paths():
    paths=[ROOT/n for n in ROOT_FILES]
    for d in RUNTIME_DIRS: paths.extend(p for p in (ROOT/d).rglob('*') if p.is_file())
    # Preserve old /public/ bookmarks without including the obsolete prototype.
    paths.extend([ROOT/'public/index.html',ROOT/'public/sw.js'])
    return sorted(paths)
def main():
    from build_privacy import build
    build()
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--no-dist',action='store_true',help='Only refresh the root website, without dist/')
    args=parser.parse_args()
    release=json.loads((ROOT/'release.json').read_text())
    assert re.fullmatch(r'v[0-9]+\.[0-9]+', release['version'])
    assert re.fullmatch(r'[0-9]{4}-[0-9]{2}-[0-9]{2}',release['updated'])
    for source,target,symbol in [('animals.json','animals-data.js','ANIMALS_DATA'),('learning-content.json','learning-data.js','LEARNING_CONTENT')]:
        value=json.loads((ROOT/'data'/source).read_text())
        (ROOT/'src'/target).write_text('window.'+symbol+' = '+json.dumps(value,ensure_ascii=False,indent=2)+';\n')
    template=(ROOT/'tools/sw-template.js').read_text()
    digest=hashlib.sha256(json.dumps(release,sort_keys=True).encode()+template.encode())
    for p in runtime_paths():
        if p.is_symlink(): raise SystemExit('Refusing symbolic link: '+str(p))
        rel=p.relative_to(ROOT).as_posix()
        if rel not in GENERATED: digest.update(rel.encode()+b'\0'+p.read_bytes()+b'\0')
    metadata={**release,'buildId':digest.hexdigest()[:16]}
    (ROOT/'build.json').write_text(json.dumps(metadata,indent=2)+'\n')
    (ROOT/'src/app-build.js').write_text('/* Generated from release.json by tools/build_site.py. */\nwindow.APP_BUILD = Object.freeze('+json.dumps(metadata)+');\n')
    files=runtime_paths()+[ROOT/'build.json']
    core=['./']+['./'+p.relative_to(ROOT).as_posix() for p in sorted(files)]
    worker=template.replace('__BUILD_ID__',json.dumps(metadata['buildId'])).replace('__APP_VERSION__',json.dumps(release['version'])).replace('__CORE_ASSETS__',json.dumps(core,indent=2))
    (ROOT/'sw.js').write_text(worker)
    if not args.no_dist:
        out=ROOT/'dist'
        if out.exists(): shutil.rmtree(out)
        for p in files+[ROOT/'sw.js',ROOT/'.nojekyll']:
            target=out/p.relative_to(ROOT);target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,target)
    print('Built '+release['version']+' ('+metadata['buildId']+'): '+str(len(core))+' offline URLs.')
    print('Root website is ready; no user-side build required.')
if __name__=='__main__':main()
