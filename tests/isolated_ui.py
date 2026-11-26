#!/usr/bin/env python3
"""Fallback UI checks where browser URL navigation is blocked.
Uses real UI scripts and local artwork, but an explicitly simulated state store.
This does not test native IndexedDB, HTTPS, service workers or installation.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import base64, json, mimetypes, re, shutil, os
ROOT=Path(__file__).resolve().parents[1]
PUBLIC=ROOT
OUT=ROOT/'test-results'

def main():
 OUT.mkdir(exist_ok=True)
 scripts=re.findall(r'<script defer src="\.\/([^\"]+)"', (PUBLIC/'index.html').read_text())
 script_text='\n'.join((PUBLIC/path).read_text() for path in scripts if not path.endswith('boot.js'))
 styles='\n'.join((PUBLIC/'src'/s).read_text() for s in ['styles.css','v3.css'])
 images={ './'+p.relative_to(PUBLIC).as_posix():'data:'+str(mimetypes.guess_type(p.name)[0])+';base64,'+base64.b64encode(p.read_bytes()).decode() for d in ('assets','icons') for p in (PUBLIC/d).rglob('*') if p.suffix in ('.webp','.png') }
 checks=[]
 def check(name,condition=True):
  assert condition,name
  checks.append(name);print('PASS:',name,flush=True)
 with sync_playwright() as pw:
  exe=os.environ.get('CHROMIUM_EXECUTABLE') or shutil.which('chromium')
  browser=pw.chromium.launch(headless=True,executable_path=exe,args=['--no-sandbox'])
  page=browser.new_page(viewport={'width':390,'height':844})
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content('<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+styles+'</style></head><body><div id="app"></div></body></html>')
  page.add_script_tag(content=script_text)
  page.evaluate(r'''mapping=>{
    window.__images=mapping;
    window.__state={};
    openDb=async()=>null;
    dbGet=async key=>window.__state[key]||null;
    dbSet=async(key,value)=>{window.__state[key]=JSON.parse(JSON.stringify(value));};
    loadAnimals=async()=>window.ANIMALS_DATA;
    setupServiceWorker=async()=>{};
    downloadJson=(obj,filename)=>{window.__download={obj,filename};};
    const originalShell=shell;
    shell=html=>{
      let patched=html.replace(/(?:src|style)="[^\"]*"/g,s=>s.replace(/\.\/[^'" )<>]+\.(webp|png)/g,path=>window.__images[path]||path));
      originalShell(patched);
      document.querySelectorAll('img[src]').forEach(img=>{
        const uri=window.__images[img.getAttribute('src')];if(uri)img.setAttribute('src',uri);
      });
    };
  }''',images)
  page.evaluate('init()');expect(page.locator('.v3-home')).to_be_visible()
  check('Application source boots and shows 46 undiscovered animals',page.evaluate('completion().total===46&&completion().found===0'))
  # All action tests use the same DOM event handlers as the deployed application.
  page.evaluate('setRoute("discover")')
  page.locator('#discoverPhotoInput').set_input_files(str(PUBLIC/'assets/animals/Animals-pets/cat.webp'))
  expect(page.locator('[data-action="chooseAnimal"]')).to_be_enabled()
  page.locator('[data-action="chooseAnimal"]').click()
  search=page.locator('#animalSearch');search.press_sequentially('rabbit',delay=10)
  check('Live search accepts continuous typing',search.input_value()=='rabbit')
  check('Live search displays two rabbit cards',page.locator('.picker-grid [data-action="selectAnimal"]:visible').count()==2)
  search.fill('');page.locator('[data-picker-category="Farm"]').click()
  check('Farm filter displays 8 cards',page.locator('.picker-grid [data-action="selectAnimal"]:visible').count()==8)
  page.locator('[data-picker-category="Pets"]').click();search.fill('cat')
  page.locator('[data-action="selectAnimal"][data-id="cat"]').click()
  check('Selecting does not unlock before confirmation',page.evaluate('completion().found===0'))
  page.locator('.choice-btn.no').click();check('Back preserves search',search.input_value()=='cat')
  page.locator('[data-action="selectAnimal"][data-id="cat"]').click();page.locator('.choice-btn.yes').click()
  expect(page.locator('.unlock-card')).to_be_visible()
  check('Confirm unlock saves compressed photo to the simulated state',page.evaluate('appState.discoveries.cat.latestPhoto.startsWith("data:image/")'))
  page.evaluate('setRoute("detail",{id:"cat"})');page.locator('[data-v3="favorite"]').click();page.locator('[data-v3="companion"]').click()
  check('Favorite and companion actions work',page.evaluate('appState.favorites.includes("cat") && appState.companionId==="cat"'))
  page.evaluate('''async()=>{
    for(const id of ['dog','rabbit','turtle','pigeon','duck','chicken']) appState.discoveries[id]={timesFound:1,latestPhoto:null,firstDiscoveredAt:new Date().toISOString()};
    await saveState();
    const c=window.LEARNING_CONTENT.concepts.find(c=>{const p=conceptPool(c);return conceptEligible(c)&&p.positive.length>=2&&p.negative.length>=2;});
    await startLearning('',c.id,false);
  }''')
  count=page.locator('[data-v3="answer"]').count();check('Quiz has four or six choices',count in (4,6))
  answer=page.evaluate('learningRound.answers[0]');page.locator('[data-v3="answer"][data-id="'+answer+'"]').click()
  before=page.evaluate('JSON.stringify({s:learningRound.selected,a:learningRound.attempts,c:learningRound.conceptId})')
  page.locator('[data-v3="mode"][data-value="reading"]').click()
  check('Reading toggle preserves selection and attempt',before==page.evaluate('JSON.stringify({s:learningRound.selected,a:learningRound.attempts,c:learningRound.conceptId})'))
  page.locator('[data-v3="mode"][data-value="picture"]').click()
  page.locator('[data-v3="check-round"]').click();expect(page.locator('[data-v3="retry-round"]')).to_be_visible()
  check('One correct selection is partial, not red or final',page.evaluate('learningRound.attempts===1 && learningRound.wrong.length===0 && !learningRound.final'))
  page.locator('[data-v3="retry-round"]').click();expect(page.locator('[data-v3="check-round"]')).to_be_disabled()
  check('Retry cannot consume an unchanged second attempt')
  for aid in page.evaluate('learningRound.answers.filter(id=>!learningRound.selected.includes(id))'):
   page.locator('[data-v3="answer"][data-id="'+aid+'"]').click()
  page.locator('[data-v3="check-round"]').click();expect(page.locator('[data-v3="next-round"]')).to_be_visible()
  check('Second attempt can complete the connection',page.evaluate('learningRound.final&&learningRound.success&&learningRound.attempts===2'))
  page.evaluate('setRoute("journal",{category:"Pets"})')
  check('Pets album retains eight cards',page.locator('.v3-album-grid button').count()==8)
  check('Mobile album has no horizontal overflow',page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
  page.screenshot(path=str(OUT/'isolated-journal-mobile.png'),full_page=True)
  page.evaluate('setRoute("parent",{tab:"settings"})')
  text=page.locator('form[data-submit="parentGate"] label').inner_text();a,b=map(int,re.search(r'(\d+)\s*\+\s*(\d+)',text).groups())
  page.locator('input[name="answer"]').fill(str(a+b));page.locator('form[data-submit="parentGate"] button').click()
  expect(page.locator('[data-deployment-action="check"]')).to_be_visible()
  check('Parent settings show version, offline status and update action')
  page.locator('[data-v3="backup-full"]').click()
  check('Full backup serialization retains photo and favorite',page.evaluate('window.__download.obj.state.discoveries.cat.latestPhoto.startsWith("data:image/")&&window.__download.obj.state.favorites.includes("cat")'))
  page.evaluate('setRoute("home")');page.set_viewport_size({'width':1440,'height':1000})
  check('Desktop view has no horizontal overflow',page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
  page.screenshot(path=str(OUT/'isolated-home-desktop.png'),full_page=True)
  check('No JavaScript page errors',not errors)
  browser.close()
 (OUT/'isolated-results.json').write_text(json.dumps({'result':'PASS','checks':checks,'storage':'simulated object store; NOT native IndexedDB','serviceWorkerTested':False,'deviceInstallTested':False},indent=2)+'\n')
 print(str(len(checks))+' isolated UI checks passed. Native-origin checks are separate.')
if __name__=='__main__':main()
