#!/usr/bin/env python3
"""Exercise v2.03 -> v3 state normalization with original field shapes.
Uses Chromium UI JavaScript with a simulated kv store, NOT native IndexedDB.
Synthetic test data never ships in the application's data directory.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import json,re,shutil
ROOT=Path(__file__).resolve().parents[1]
checks=[]
def check(name,condition):
    assert condition,name
    checks.append(name)
    print('PASS:',name)
def main():
    scripts=re.findall(r'<script defer src="\./([^"]+)"',(ROOT/'index.html').read_text())
    js='\n'.join((ROOT/f).read_text() for f in scripts if not f.endswith('boot.js'))
    old={
      'profile':{'name':'Family test','favoriteAnimal':'Cat','avatar':'data:image/png;base64,TEST_AVATAR'},
      'discoveries':{
        'cat':{'animalId':'cat','timesFound':4,'latestPhoto':'data:image/webp;base64,TEST_PHOTO','firstDiscoveredAt':'2026-07-01T10:00:00.000Z','lastDiscoveredAt':'2026-11-01T10:00:00.000Z'},
        'custom-test':{'animalId':'custom-test','timesFound':1,'latestPhoto':'data:image/webp;base64,TEST_CUSTOM_PHOTO','firstDiscoveredAt':'2026-07-02T10:00:00.000Z'}
      },
      'customAnimals':[
        {'id':'custom-test','name':'Test creature','category':'Wild','animalClass':'Mammal','imageData':'data:image/png;base64,TEST_ART','published':True},
        {'id':'custom-draft','name':'Draft creature','category':'Other','published':False}
      ],
      'mysteries':[{'id':'mystery-test','photo':'data:image/webp;base64,TEST_MYSTERY','createdAt':'2026-07-02T10:00:00.000Z'}],
      'readyReveals':[{'id':'reveal-test','animalId':'custom-test','photo':'data:image/webp;base64,TEST_REVEAL'}],
      'settings':{'cameraEnabled':False,'manualUnlockEnabled':True,'soundsEnabled':False},
      'quizWins':7,'appVersion':'v2.03','updatedAt':'2026-07-02T10:00:00.000Z'
    }
    with sync_playwright() as p:
        b=p.chromium.launch(headless=True,executable_path=shutil.which('chromium'),args=['--no-sandbox'])
        page=b.new_page();page.set_content('<html><body><div id="app"></div></body></html>');page.add_script_tag(content=js)
        page.evaluate('''old => {
          window.__kv={animalQuestState:JSON.parse(JSON.stringify(old))};
          openDb=async()=>null;
          dbGet=async k=>window.__kv[k]||null;
          dbSet=async(k,v)=>{window.__kv[k]=JSON.parse(JSON.stringify(v));};
          loadAnimals=async()=>window.ANIMALS_DATA;
          setupServiceWorker=async()=>{};
        }''',old)
        page.evaluate('init()');expect(page.locator('.v3-home')).to_be_visible()
        actual=page.evaluate('appState')
        for k in ['profile','discoveries','customAnimals','mysteries','readyReveals','settings','quizWins']:
            check('v2.03 '+k+' survives normalization',actual[k]==old[k])
        check('Pre-v3 snapshot preserves the complete old state',page.evaluate('window.__kv["animalQuestState-pre-v3-backup"]')==old)
        check('Typed favorite maps to discovered cat',actual['favorites']==['cat'] and actual['companionId']=='cat')
        check('New schema and learning defaults are present',actual['schemaVersion']==3 and actual['preferences']['mode']=='picture' and actual['learning']['concepts']=={} and actual['learning']['history']==[] and actual['learning']['recentBoards']==[])
        check('Published custom animal counts, draft stays hidden',page.evaluate('completion().total===51 && completion().found===2 && !allAnimals().some(a=>a.id==="custom-draft")'))
        page.evaluate('saveState()')
        saved=page.evaluate('window.__kv.animalQuestState')
        check('Saving the upgrade retains both photos and handwritten artwork',saved['discoveries']==old['discoveries'] and saved['customAnimals']==old['customAnimals'])
        check('Saving records the new release without replacing the rollback snapshot',saved['appVersion']==json.loads((ROOT/'release.json').read_text())['version'] and page.evaluate('window.__kv["animalQuestState-pre-v3-backup"]')==old)
        # A second initialization loads the stored new state and must be idempotent.
        page.evaluate('init()');expect(page.locator('.v3-home')).to_be_visible()
        check('Reloaded v3 state retains counts, favorites, mysteries, and reveal queue',page.evaluate('appState.discoveries.cat.timesFound===4 && appState.favorites[0]==="cat" && appState.mysteries.length===1 && appState.readyReveals.length===1'))
        b.close()
    (ROOT/'test-results').mkdir(exist_ok=True)
    (ROOT/'test-results/upgrade-results.json').write_text(json.dumps({'result':'PASS','checks':checks,'storage':'simulated kv store; not a native IndexedDB migration test','fixture':'synthetic v2.03-format data; not user data'},indent=2)+'\n')
    print(str(len(checks))+' upgrade checks passed.')
if __name__=='__main__':main()
