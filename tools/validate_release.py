#!/usr/bin/env python3
"""Static integrity checks for the extracted Animal Quest release (stdlib only)."""
from pathlib import Path
from collections import Counter
import argparse
import json
import re
import shutil
import subprocess

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT

def embedded(path, assignment):
    text = path.read_text(encoding='utf-8').strip()
    assert text.startswith(assignment), 'Missing assignment: ' + str(path)
    return json.loads(text[len(assignment):].strip().rstrip(';'))

def main():
    global PUBLIC
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--site', default='.', help='Directory to validate, relative to repository root')
    args = parser.parse_args()
    PUBLIC = (ROOT / args.site).resolve()
    assert (PUBLIC / 'index.html').is_file(), 'No deployable index.html at site root'
    animals = json.loads((PUBLIC / 'data/animals.json').read_text(encoding='utf-8'))
    assert len(animals) == 50 and len({a['id'] for a in animals}) == 50
    assert Counter(a['category'] for a in animals) == Counter(Pets=8, Farm=8, Bugs=9, City=8, Wild=7, Zoo=10)
    assert animals == embedded(PUBLIC / 'src/animals-data.js', 'window.ANIMALS_DATA =')
    assert all(len(a['funFacts']) == 2 for a in animals)
    content = json.loads((PUBLIC / 'data/learning-content.json').read_text())
    assert content == embedded(PUBLIC / 'src/learning-data.js', 'window.LEARNING_CONTENT =')
    assert len(content['concepts']) == 27
    new_ids = {'seagull','pelican','crab','owl'}
    animal_map = {a['id']:a for a in animals}
    assert animal_map['seagull']['size'] == 'Small'
    assert all(not animal_map[i]['sizeLearning']['eligible'] for i in new_ids | {'duck','chicken'})
    for animal in animals:
        traits=animal['traits'];assert traits['schemaVersion']==1
        assert traits['classification']['groupId']
        assert traits['size']['display']['bands']
        for domain in ('food','habitat'):
            assert set(traits[domain]['includes']).isdisjoint(traits[domain]['excludes'])
        assessment=traits['size']['assessment']
        assert (assessment['state']=='journal-band') == animal['sizeLearning']['eligible']
        if assessment['state']=='journal-band':assert assessment['band']==animal['sizeLearning']['band']
    for c in content['concepts']:
        assert c['predicate']['domain'] in ('size','food','habitat','group','relatives')
        assert 'matches' not in c and 'contrasts' not in c
        assert c['contentRevision']=='v3.07-attributes-1'
    for asset in ['feeding-bowl','mammal-babies-milk','bird-feather-eggs','reptile-scales-egg','food-shellfish']:
        assert (PUBLIC/'assets/v306'/str(asset+'.webp')).is_file(), asset
    assert (PUBLIC/'data/content-review-v306.json').is_file()
    assert (PUBLIC/'data/content-review-v307.json').is_file()
    for f in ('quiz-engine.js','state-store.js','parent-drafts.js','peek.js','v307-ui.js','quiz-limits.js','play-controls.js'):
        assert (PUBLIC/'src'/f).is_file()
    ids = {a['id'] for a in animals}
    assert {'seagull','pelican','crab','owl'} <= ids
    for c in content['concepts']:
        assert not c.get('referenceAnimal'), 'No discovered reference prerequisite'
    assert len([c for c in content['concepts'] if c.get('sizeBand')]) == 5
    assert (PUBLIC/'src/photo-review.js').is_file()
    assert (PUBLIC/'src/v304.css').is_file()
    stickers = embedded(PUBLIC / 'src/sticker-index.js', 'window.ANIMAL_STICKERS =')
    assert set(stickers) == ids
    for path in stickers.values():
        assert (PUBLIC / path).is_file() and (PUBLIC / path).stat().st_size > 0, path
    assets = list((PUBLIC / 'assets/v3').rglob('*.webp'))
    assert len(assets) == 48, len(assets)
    sw = (PUBLIC / 'sw.js').read_text()
    match = re.search(r'const CORE_ASSETS = (\[.*?\]);', sw, re.S)
    assert match, 'Service worker precache list missing'
    cached = json.loads(match.group(1))
    for path in cached:
        if path != './':
            assert (PUBLIC / path).is_file(), 'Precache file missing: ' + path
    html = (PUBLIC / 'index.html').read_text()
    for path in re.findall(r'(?:src|href)="(\./[^"]+)"', html):
        assert (PUBLIC / path).is_file() and (PUBLIC / path).stat().st_size > 0, path
        assert path in cached, 'Entry-point dependency not precached: ' + path
    all_js = '\n'.join(p.read_text() for p in (PUBLIC / 'src').glob('*.js'))
    for rel in set(re.findall(r'\./assets/[A-Za-z0-9_./-]+\.(?:png|webp)', all_js)):
        assert (PUBLIC / rel).is_file(), 'Runtime asset missing: ' + rel
    manifest = json.loads((PUBLIC / 'manifest.webmanifest').read_text())
    assert manifest['id'] == './' and manifest['start_url'] == './'
    for icon in manifest['icons']:
        assert (PUBLIC / icon['src']).is_file(), icon['src']
    assert not list(PUBLIC.rglob('*.woff*')) and not list(PUBLIC.rglob('*.ttf'))
    release = json.loads((ROOT / 'release.json').read_text())
    build = json.loads((PUBLIC / 'build.json').read_text())
    assert build['version'] == release['version']
    assert build['updated'] == release['updated']
    assert build['buildId'] in sw
    assert 'little-explorer-animal-quest-db' in (PUBLIC / 'src/app.js').read_text()
    assert "const STATE_KEY = 'animalQuestState'" in (PUBLIC / 'src/app.js').read_text()
    assert 'window.APP_BUILD' in (PUBLIC / 'src/app-build.js').read_text()
    assert '.github/workflows' not in cached
    assert (PUBLIC / '.nojekyll').is_file()
    assert not list(PUBLIC.rglob('*full-backup*.json')), 'A private backup must never be deployed'
    # Root-absolute runtime paths would break a GitHub project URL (/repository/).
    assert not re.search(r'(?:src|href)=["\']/[^/]', html), 'Root-relative URL in entry page'
    for filename in ('manifest.webmanifest','build.json'):
        assert './' + filename in cached
    for a in animals:
        assert (PUBLIC / a['image']).is_file(), 'Missing animal art: ' + a['id']
    assert "data-deployment-action" in (PUBLIC / 'src/pwa-runtime.js').read_text()
    node = shutil.which('node')
    if node:
        for path in PUBLIC.rglob('*.js'):
            subprocess.run([node, '--check', str(path)], check=True, capture_output=True)
    assert './privacy.html' in cached
    for f in ('privacy-controls.js','support-model.js','parent-security.js','publisher-config.js','privacy-content.js'):
        assert (PUBLIC/'src'/f).is_file()
    publisher=json.loads((PUBLIC/'data/publisher-config.json').read_text())
    assert 'window.AQ_PUBLISHER' in (PUBLIC/'src/publisher-config.js').read_text()
    assert 'josemariaherranmarco@gmail.com' not in all_js
    assert 'Privacy policy' in (PUBLIC/'privacy.html').read_text()
    print('PASS: new privacy dependencies and public/offline policy exist; no personal mailbox in active scripts.')
    print('PASS: 50 stable animals; 100 fact entries; 27 attribute-driven templates; complete retained artwork; 50 descriptive size states.')
    print('PASS: %d precached runtime URLs and all entry-point references exist.' % len(cached))
    print('PASS: JavaScript syntax.' if node else 'NOTE: Node.js absent; JavaScript syntax check skipped.')
    print('PASS: relative URLs, manifest identity, version metadata and existing database keys.')
    print('For browser/IndexedDB/offline tests, run tests/browser_smoke.py; device installation still requires a phone test.')

if __name__ == '__main__':
    main()
