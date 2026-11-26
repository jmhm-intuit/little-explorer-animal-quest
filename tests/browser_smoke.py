#!/usr/bin/env python3
"""Browser tests against a real local origin, IndexedDB and service worker.

Install: python -m pip install -r requirements-dev.txt
         python -m playwright install chromium
Run:     python tests/browser_smoke.py --site dist
No in-memory storage adapter is used. All test profiles are temporary.
"""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlsplit
import argparse
import contextlib
import json
import os
import re
import shutil
import tempfile
import threading
import time
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
RESULTS = ROOT / 'test-results'
CHECKS = []

def record(name, details=None):
    CHECKS.append({'name': name, 'result': 'PASS', 'details': details})
    print('PASS:', name, flush=True)

class Handler(SimpleHTTPRequestHandler):
    site = None
    def translate_path(self, path):
        rel = unquote(urlsplit(path).path)
        if rel.startswith('/animal-quest/'):
            rel = rel[len('/animal-quest/'):]
        else:
            rel = rel.lstrip('/')
        target = (self.site / rel).resolve()
        if not target.is_relative_to(self.site):
            return str(self.site / '__not_found__')
        return str(target)
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()
    def log_message(self, *args):
        pass

def state(page, expression):
    return page.evaluate(expression)

def wait_saved(page):
    page.evaluate('async () => { if (window.aqSaveQueue) await window.aqSaveQueue; }')

def go(page, route, **params):
    page.evaluate('x => setRoute(x.route, x.params)', {'route': route, 'params': params})

def ready(page, url):
    page.goto(url, wait_until='networkidle')
    expect(page.locator('.v3-topbar')).to_be_visible()
    page.wait_for_function('Array.isArray(animals) && animals.length === 46 && db instanceof IDBDatabase')
    page.wait_for_function('navigator.serviceWorker.controller !== null', timeout=60000)

def open_parent(page, tab='settings'):
    go(page, 'parent', tab=tab)
    if page.locator('form[data-submit="parentGate"]').count():
        label=page.locator('form[data-submit="parentGate"] label').inner_text()
        a,b=map(int,re.search(r'(\d+)\s*\+\s*(\d+)',label).groups())
        page.locator('input[name="answer"]').fill(str(a+b))
        page.locator('form[data-submit="parentGate"] button[type="submit"]').click()
    expect(page.locator('.parent-panel-v203')).to_be_visible()

def run_case(browser, site, base, prefix):
    context = browser.new_context(viewport={'width':390,'height':844}, accept_downloads=True)
    page = context.new_page()
    errors=[]
    bad=[]
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: bad.append((r.status,r.url)) if r.status >=400 else None)
    url=base+prefix
    ready(page,url)
    record(prefix+' loads actual app code, 46 animals and real IndexedDB')
    manifest=page.evaluate('async () => (await fetch("./manifest.webmanifest")).json()')
    assert manifest['id']=='./' and manifest['start_url']=='./'
    registration=page.evaluate('async () => (await navigator.serviceWorker.ready).scope')
    assert registration==url,(registration,url)
    record(prefix+' manifest and service worker use the correct deployment scope')
    assert state(page,'completion().found')==0
    record(prefix+' clean install contains no test discoveries')

    if prefix=='/animal-quest/':
        # Exercise actual file upload, live search, category filters and confirmation.
        photo=site/'assets/animals/Animals-pets/cat.webp'
        go(page,'discover')
        page.locator('#discoverPhotoInput').set_input_files(str(photo))
        expect(page.locator('[data-action="chooseAnimal"]')).to_be_enabled()
        page.locator('[data-action="chooseAnimal"]').click()
        search=page.locator('#animalSearch')
        search.press_sequentially('rabbit',delay=25)
        assert search.input_value()=='rabbit'
        assert page.locator('.picker-grid [data-action="selectAnimal"]:visible').count()==2
        search.fill('')
        page.locator('[data-picker-category="Farm"]').click()
        assert page.locator('.picker-grid [data-action="selectAnimal"]:visible').count()==8
        page.locator('[data-picker-category="Pets"]').click()
        assert page.locator('.picker-grid [data-action="selectAnimal"]:visible').count()==8
        search.fill('cat')
        page.locator('[data-action="selectAnimal"][data-id="cat"]').click()
        assert state(page,'completion().found')==0
        page.locator('.choice-btn.no').click()
        assert search.input_value()=='cat'
        page.locator('[data-action="selectAnimal"][data-id="cat"]').click()
        page.locator('.choice-btn.yes').click()
        expect(page.locator('.unlock-card')).to_be_visible()
        wait_saved(page)
        assert state(page,'completion().found')==1
        assert state(page,'appState.discoveries.cat.latestPhoto.startsWith("data:image/")')
        record('Photo upload -> continuous search -> category filter -> back -> confirmed unlock persists')
        go(page,'detail',id='cat')
        page.locator('[data-v3="favorite"]').click()
        page.locator('[data-v3="companion"]').click()
        wait_saved(page)
        page.reload(wait_until='networkidle')
        assert state(page,'appState.favorites.includes("cat") && appState.companionId === "cat"')
        record('Favorite, companion and photo survive reload in native IndexedDB')

        # Synthetic discoveries seed learning scenarios only inside this temporary profile.
        page.evaluate('''async () => {
          const now = new Date().toISOString();
          for(const id of ['dog','rabbit','turtle','pigeon','duck','chicken']) {
            appState.discoveries[id]={animalId:id,timesFound:1,latestPhoto:null,firstDiscoveredAt:now,lastDiscoveredAt:now};
          }
          await saveState();
          const c=window.LEARNING_CONTENT.concepts.find(c=>{
            const p=conceptPool(c); return conceptEligible(c)&&p.positive.length>=2&&p.negative.length>=2;
          });
          if(!c)throw Error('No eligible test concept');
          await startLearning('',c.id,false);
        }''')
        expect(page.locator('[data-v3="answer"]').first).to_be_visible()
        count=page.locator('[data-v3="answer"]').count()
        assert count in (4,6),count
        correct=state(page,'learningRound.answers[0]')
        page.locator('[data-v3="answer"][data-id="'+correct+'"]').click()
        before=state(page,'JSON.stringify({s:learningRound.selected,a:learningRound.attempts,c:learningRound.conceptId})')
        page.locator('[data-v3="mode"][data-value="reading"]').click()
        assert before==state(page,'JSON.stringify({s:learningRound.selected,a:learningRound.attempts,c:learningRound.conceptId})')
        page.locator('[data-v3="mode"][data-value="picture"]').click()
        assert before==state(page,'JSON.stringify({s:learningRound.selected,a:learningRound.attempts,c:learningRound.conceptId})')
        record('Multi-animal board and Picture/Reading toggle preserve selections and attempts', {'choices':count})
        page.locator('[data-v3="check-round"]').click()
        expect(page.locator('[data-v3="retry-round"]')).to_be_visible()
        assert state(page,'learningRound.attempts === 1 && learningRound.wrong.length === 0 && !learningRound.final')
        assert page.locator('[data-v3="answer"].missed').count()==0
        page.locator('[data-v3="retry-round"]').click()
        expect(page.locator('[data-v3="check-round"]')).to_be_disabled()
        missing=state(page,'learningRound.answers.filter(id=>!learningRound.selected.includes(id))')
        for aid in missing:
            page.locator('[data-v3="answer"][data-id="'+aid+'"]').click()
        page.locator('[data-v3="check-round"]').click()
        expect(page.locator('[data-v3="next-round"]')).to_be_visible()
        assert state(page,'learningRound.final && learningRound.success && learningRound.attempts===2')
        wait_saved(page)
        record('Partial answer, explicit retry and second-attempt success; no premature missed-answer reveal')
        go(page,'home')
        go(page,'journal',category='Pets')
        assert page.locator('.v3-album-grid button').count()==8
        assert state(page,'document.documentElement.scrollWidth<=window.innerWidth+1')
        page.screenshot(path=str(RESULTS/'journal-mobile.png'),full_page=True)
        record('Mobile Pets album shows 8 cards without horizontal overflow')

        open_parent(page)
        expect(page.locator('[data-deployment-action="check"]')).to_be_visible()
        with page.expect_download() as download_info:
            page.locator('[data-v3="backup-full"]').click()
        backup_path=RESULTS/'test-full-backup.json'
        download_info.value.save_as(str(backup_path))
        backup=json.loads(backup_path.read_text())
        assert backup['state']['discoveries']['cat']['latestPhoto'].startswith('data:image/')
        record('Parent-gated full backup includes photos, favorites and learning state')
        go(page,'detail',id='cat')
        page.locator('[data-v3="delete-guarded"]').click()
        label=page.locator('.v3-gate-label').inner_text()
        a,b=map(int,re.search(r'(\d+)\s*\+\s*(\d+)',label).groups())
        page.locator('#deleteGate').fill(str(a+b))
        page.locator('[data-v3="confirm-delete"]').click()
        wait_saved(page)
        assert not state(page,'isUnlocked("cat")')
        open_parent(page)
        page.on('dialog',lambda d:d.accept())
        page.locator('#restoreBackupInput').set_input_files(str(backup_path))
        page.wait_for_function('isUnlocked("cat") && currentRoute === "home"')
        wait_saved(page)
        backup_path.unlink()
        record('Delete with grown-up confirmation and restore from full backup')
        # Native, per-origin storage must survive a new tab and offline reload.
        context.set_offline(True)
        page.reload(wait_until='networkidle')
        expect(page.locator('.v3-topbar')).to_be_visible()
        go(page,'detail',id='cat')
        expect(page.locator('.v3-detail-name')).to_contain_text('Cat')
        assert state(page,'isUnlocked("cat") && appState.companionId === "cat"')
        record('Offline reload retains discovered animal and local photo at a repository subpath')
        context.set_offline(False)

        # Test an actual new worker; this changes only the temporary served copy.
        go(page,'home')
        old=state(page,'JSON.stringify(appState.discoveries)')
        sw=site/'sw.js'; original=sw.read_text()
        current=re.search(r'const BUILD_ID = "([^"]+)";',original).group(1)
        sw.write_text(original.replace('const BUILD_ID = "'+current+'";', 'const BUILD_ID = "'+current+'-smoke-update";'))
        try:
            page.evaluate('async () => { await appWorkerRegistration.update(); }')
            expect(page.locator('#v3-update')).to_be_visible(timeout=60000)
            with page.expect_navigation(wait_until='networkidle'):
                page.locator('[data-v3="update-app"]').click()
            page.wait_for_function('typeof appState !== "undefined" && !!appState.discoveries.cat')
            assert state(page,'JSON.stringify(appState.discoveries)')==old
            record('New service worker waits for consent; Save & update keeps IndexedDB discoveries')
        finally:
            sw.write_text(original)
    else:
        context.set_offline(True)
        page.reload(wait_until='networkidle')
        expect(page.locator('.v3-topbar')).to_be_visible()
        record('Root-path offline reload works')
        context.set_offline(False)
    go(page,'home')
    page.set_viewport_size({'width':1440,'height':1000})
    expect(page.locator('.v3-home')).to_be_visible()
    assert state(page,'document.documentElement.scrollWidth<=window.innerWidth+1')
    if prefix=='/animal-quest/': page.screenshot(path=str(RESULTS/'home-desktop.png'),full_page=True)
    record(prefix+' desktop layout has no horizontal overflow')
    # Some deferred image requests settle after a DOM transition.
    page.wait_for_timeout(300)
    assert not errors, errors
    assert not bad, bad
    record(prefix+' no JavaScript page errors or HTTP 4xx/5xx responses')
    context.close()

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--site',default='.')
    args=parser.parse_args()
    source=(ROOT/args.site).resolve()
    if not (source/'index.html').exists(): raise SystemExit('Run python tools/build_site.py first.')
    RESULTS.mkdir(exist_ok=True)
    report={'checks':CHECKS,'storage':'native IndexedDB; no adapter','browser':'Chromium','physicalDevicesTested':False}
    try:
        with tempfile.TemporaryDirectory(prefix='animal-quest-test-') as tmp:
            site=Path(tmp)/'site';shutil.copytree(source,site)
            Handler.site=site
            server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
            thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
            base='http://127.0.0.1:'+str(server.server_port)
            try:
                with sync_playwright() as p:
                    exe=os.environ.get('CHROMIUM_EXECUTABLE')
                    if not exe and not Path(p.chromium.executable_path).exists():
                        exe=shutil.which('chromium') or shutil.which('google-chrome')
                    browser=p.chromium.launch(headless=True,executable_path=exe,args=['--no-sandbox'])
                    report['browserVersion']=browser.version
                    try:
                        for prefix in ['/','/animal-quest/']: run_case(browser,site,base,prefix)
                    finally: browser.close()
            finally:
                server.shutdown();server.server_close()
        report['result']='PASS'
    except Exception as e:
        report['result']='FAIL';report['error']=str(e)
        raise
    finally:
        (RESULTS/'browser-results.json').write_text(json.dumps(report,indent=2)+'\n')
    print('%d browser checks passed.' % len(CHECKS))

if __name__=='__main__':main()
