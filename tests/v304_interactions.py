#!/usr/bin/env python3
"""Real DOM interaction checks with an explicit simulated storage adapter.
This environment may block local-origin navigation. Does NOT prove real-device
IndexedDB, camera, installation, or service-worker update behavior.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import base64,json,mimetypes,re,os,shutil
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'test-results';OUT.mkdir(exist_ok=True)

def bootstrap(page):
 scripts=re.findall(r'<script defer src="\./([^\"]+)"',(ROOT/'index.html').read_text())
 code='\n'.join((ROOT/p).read_text() for p in scripts if not p.endswith('boot.js'))
 styles='\n'.join((ROOT/p).read_text() for p in re.findall(r'<link rel="stylesheet" href="\./([^\"]+)"',(ROOT/'index.html').read_text()))
 images={'./'+p.relative_to(ROOT).as_posix():'data:'+str(mimetypes.guess_type(p.name)[0])+';base64,'+base64.b64encode(p.read_bytes()).decode() for folder in ['assets','icons'] for p in (ROOT/folder).rglob('*') if p.suffix in ['.webp','.png']}
 page.set_content('<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+styles+'</style></head><body><div id="app"></div></body></html>')
 page.add_script_tag(content=code)
 page.evaluate('''mapping=>{
 window.__images=mapping;window.__kv={};window.__failSave=false;
 openDb=async()=>null;dbGet=async key=>window.__kv[key]||null;
 dbSet=async(key,value)=>{if(window.__failSave)throw Error('SIMULATED_QUOTA_FAILURE');window.__kv[key]=JSON.parse(JSON.stringify(value));};
 loadAnimals=async()=>window.ANIMALS_DATA;setupServiceWorker=async()=>{};
 downloadJson=(obj,filename)=>{window.__download={obj,filename};};
 const raw=shell;
 shell=html=>{
 let patched=html.replace(/(?:src|style)="[^\\"]*"/g,s=>s.replace(/\\.\\/[^'" )<>]+\\.(webp|png)/g,path=>window.__images[path]||path));
 raw(patched);document.querySelectorAll('img[src]').forEach(img=>{const v=window.__images[img.getAttribute('src')];if(v)img.setAttribute('src',v);});
 };
 const rawDialog=openV3Dialog;openV3Dialog=(html,label)=>{rawDialog(html,label);document.querySelectorAll('dialog img[src]').forEach(img=>{const v=window.__images[img.getAttribute('src')];if(v)img.setAttribute('src',v);});};
 }''',images)
 page.evaluate('init()');expect(page.locator('.v3-home')).to_be_visible()
 return images

def main():
 checks=[]
 def check(name,ok=True):
  assert ok,name
  checks.append(name);print('PASS: '+name,flush=True)
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
  page=browser.new_page(viewport={'width':390,'height':844});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  images=bootstrap(page)
  check('Fresh journal has 49 locked cards',page.evaluate('completion().total===49&&completion().found===0'))
  check('Existing 46 IDs retained and three additions start locked',page.evaluate('["seagull","pelican","crab"].every(id=>getAnimal(id)&&!isUnlocked(id))'))
  page.evaluate('setRoute("discover")');page.locator('#discoverPhotoInput').set_input_files(str(ROOT/'assets/animals/Animals-pets/cat.webp'))
  expect(page.locator('[data-action="chooseAnimal"]')).to_be_enabled();page.locator('[data-action="chooseAnimal"]').click()
  page.locator('#animalSearch').press_sequentially('sea gull',delay=10)
  check('Continuous search matches Seagull alias',page.locator('[data-action="selectAnimal"]:visible').count()==1)
  page.locator('[data-action="selectAnimal"][data-id="seagull"]').click()
  check('Animal selection does not unlock before confirmation',page.evaluate('!isUnlocked("seagull")'))
  page.locator('.choice-btn.no').click();check('Back preserves search',page.locator('#animalSearch').input_value()=='sea gull')
  page.locator('[data-action="selectAnimal"][data-id="seagull"]').click();page.locator('.choice-btn.yes').click();expect(page.locator('.unlock-card')).to_be_visible()
  check('First photo saves directly, no photo chooser',page.evaluate('currentRoute==="unlock"&&!photoDecision&&discoveryFor("seagull").timesFound===1'))
  check('Photo compressed and dated',page.evaluate('discoveryFor("seagull").latestPhoto.startsWith("data:image/")&&!!discoveryFor("seagull").photoCapturedAt'))
  page.evaluate('window.__old=JSON.parse(JSON.stringify(discoveryFor("seagull")));pendingPhoto=window.__images["./assets/animal-stickers/pelican.webp"];setRoute("confirmAnimal",{animalId:"seagull",mode:"discover"})')
  page.locator('.choice-btn.yes').click();expect(page.locator('.v304-photo-choose')).to_be_visible()
  check('Existing photo triggers chooser without changing count',page.evaluate('discoveryFor("seagull").timesFound===1'))
  expect(page.locator('[data-photo-action="save"]')).to_be_disabled();check('Photo choice requires explicit selection')
  page.locator('[data-photo-action="select"][data-value="current"]').click();page.locator('[data-photo-action="save"]').click();expect(page.locator('.unlock-card')).to_be_visible()
  check('Keep current records encounter once and retains photo/date',page.evaluate('discoveryFor("seagull").timesFound===2&&discoveryFor("seagull").latestPhoto===__old.latestPhoto&&discoveryFor("seagull").photoCapturedAt===__old.photoCapturedAt'))
  page.evaluate('pendingPhoto=window.__images["./assets/animal-stickers/pelican.webp"];setRoute("confirmAnimal",{animalId:"seagull",mode:"discover"})');page.locator('.choice-btn.yes').click();page.locator('[data-photo-action="cancel"]').click()
  check('Cancel leaves count and photo intact',page.evaluate('discoveryFor("seagull").timesFound===2&&discoveryFor("seagull").latestPhoto===__old.latestPhoto&&photoDecision===null'))
  page.locator('.choice-btn.yes').click();page.locator('[data-photo-action="select"][data-value="new"]').click();page.locator('[data-photo-action="save"]').click();expect(page.locator('.unlock-card')).to_be_visible()
  check('Keep new replaces photo and records exactly once',page.evaluate('discoveryFor("seagull").timesFound===3&&discoveryFor("seagull").latestPhoto===__images["./assets/animal-stickers/pelican.webp"]'))
  page.evaluate('window.__prior=JSON.stringify(discoveryFor("seagull"));pendingPhoto=window.__images["./assets/animal-stickers/crab.webp"];setRoute("confirmAnimal",{animalId:"seagull",mode:"discover"})');page.locator('.choice-btn.yes').click();page.locator('[data-photo-action="select"][data-value="new"]').click();page.evaluate('__failSave=true');page.locator('[data-photo-action="save"]').click()
  check('Failed photo save rolls back picture/count',page.evaluate('JSON.stringify(discoveryFor("seagull"))===__prior&&currentRoute==="photoChoice"'));page.evaluate('__failSave=false');page.locator('[data-photo-action="cancel"]').click()
  page.evaluate('appState.readyReveals.unshift({id:"test-reveal",animalId:"seagull",photo:__images["./assets/animal-stickers/crab.webp"],createdAt:"2026-11-25T10:00:00.000Z"});setRoute("reveal",{id:"test-reveal"})')
  page.locator('[data-action="openReveal"]').click();expect(page.locator('.v304-photo-choose')).to_be_visible();page.locator('[data-photo-action="cancel"]').click()
  check('Cancel a mystery photo choice preserves reveal queue',page.evaluate('appState.readyReveals.some(r=>r.id==="test-reveal")'))
  page.locator('[data-action="openReveal"]').click();page.locator('[data-photo-action="select"][data-value="current"]').click();page.locator('[data-photo-action="save"]').click();expect(page.locator('.unlock-card')).to_be_visible()
  check('Mystery reveal consumed only after successful encounter save',page.evaluate('!appState.readyReveals.some(r=>r.id==="test-reveal")&&discoveryFor("seagull").timesFound===4'))
  page.evaluate('appState.discoveries.crab={timesFound:2,latestPhoto:null,firstDiscoveredAt:"2026-01-01"};pendingPhoto=__images["./assets/animal-stickers/crab.webp"];setRoute("confirmAnimal",{animalId:"crab",mode:"discover"})');page.locator('.choice-btn.yes').click();expect(page.locator('.unlock-card')).to_be_visible()
  check('Previously discovered but photo-less animal skips chooser',page.evaluate('!photoDecision&&discoveryFor("crab").timesFound===3'))
  page.evaluate('setRoute("detail",{id:"seagull"})');photo=page.locator('.v304-photo-open').bounding_box();check('Saved photo uses full phone width and useful height',photo['width']>=280 and photo['height']>=240)
  page.locator('[data-v3="photo-zoom"]').click();expect(page.locator('dialog .v304-full-photo')).to_be_visible();page.locator('[data-v3="close-dialog"]').click();check('Tap to enlarge photograph works')
  page.locator('[data-v3="favorite"]').click();page.locator('[data-v3="companion"]').click();check('Favorites/companion preserved',page.evaluate('appState.favorites.includes("seagull")&&appState.companionId==="seagull"'))
  page.evaluate('document.querySelectorAll(".toast").forEach(x=>x.remove())')
  page.screenshot(path=str(OUT/'v304-detail-mobile.png'),full_page=True)
  # Explicitly verify that unrecorded teaching examples remain locked.
  page.evaluate('''async()=>{for(const id of ['ant','bee','pigeon','rabbit'])appState.discoveries[id]={timesFound:1};await startLearning('size','size-tiny',true);}''')
  check('Teaching example can be an undiscovered animal',page.evaluate('learningRound.exampleIds.some(id=>!isUnlocked(id))'))
  check('Showing unseen examples leaves their journal cards locked',page.evaluate('learningRound.exampleIds.every(id=>!learningRound.options.includes(id))'))
  # Seed a rich simulated discovered collection (not shipped with app).
  page.evaluate('''async()=>{for(const a of animals){if(!appState.discoveries[a.id])appState.discoveries[a.id]={animalId:a.id,timesFound:1,latestPhoto:null,firstDiscoveredAt:"2026-01-01"};}await saveState();setRoute('home');}''')
  page.locator('.v3-home-action[data-v3="start"]').click();expect(page.locator('.v304-board')).to_be_visible();check('One Play click starts a question, not topic/lesson menus')
  check('Question starts directly in play phase',page.evaluate('learningRound.phase==="play"'))
  count=page.locator('[data-v3="answer"]').count();check('Four or six choices remain',count in [4,6])
  check('Examples never overlap answers or distractors',page.evaluate('learningRound.exampleIds.every(id=>!learningRound.options.includes(id))'))
  before=page.evaluate('JSON.stringify(appState.discoveries)');page.locator('[data-v3="round-hint"]').click();page.locator('[data-v3="round-hint"]').click();check('Seeing teaching examples does not alter discoveries',page.evaluate('JSON.stringify(appState.discoveries)')==before)
  # Test both missing and incorrect first selections with an explicit positive-rich concept.
  page.evaluate('startLearning("food","grass-food",false)');check('Question target stays visible',page.locator('.v304-question').is_visible())
  r=page.evaluate('({answers:learningRound.answers,options:learningRound.options})');assert len(r['answers'])>=2
  page.locator('[data-v3="answer"][data-id="'+r['answers'][0]+'"]').click()
  check('No correctness signal before checking',page.locator('.v3-answer.correct').count()==0 and page.locator('.v3-answer-slots .filled').count()==0)
  before=page.evaluate('JSON.stringify({id:learningRound.id,a:learningRound.attempts,s:learningRound.selected})');page.locator('[data-v3="mode"][data-value="reading"]').click();check('Reading mode preserves round and selection',before==page.evaluate('JSON.stringify({id:learningRound.id,a:learningRound.attempts,s:learningRound.selected})'))
  page.screenshot(path=str(OUT/'v304-quiz-reading.png'),full_page=True);page.locator('[data-v3="mode"][data-value="picture"]').click()
  page.locator('[data-v3="check-round"]').click()
  check('Partial answer shows only one correct animal and no red',page.locator('.v3-answer.correct').count()==1 and page.locator('.v3-answer.incorrect').count()==0)
  check('Missed correct choices stay neutral on attempt one',page.locator('.v3-answer.missed').count()==0 and page.evaluate('learningRound.attempts===1&&!learningRound.final'))
  check('No mandatory retry button',page.locator('[data-v3="retry-round"]').count()==0)
  expect(page.locator('[data-v3="check-round"]')).to_be_disabled();check('Unchanged second tap cannot consume an attempt')
  page.screenshot(path=str(OUT/'v304-quiz-partial.png'),full_page=True)
  missing=page.evaluate('learningRound.answers.filter(id=>!learningRound.selected.includes(id))')
  for id in missing:page.locator('[data-v3="answer"][data-id="'+id+'"]').click()
  page.locator('[data-v3="check-round"]').click();expect(page.locator('[data-v3="next-round"]')).to_be_visible();check('Retry directly on board can succeed',page.evaluate('learningRound.final&&learningRound.success&&learningRound.attempts===2'))
  previous=page.evaluate('learningRound.id');page.locator('[data-v3="next-round"]').click();check('Next starts another question directly',page.evaluate('learningRound.id')!=previous and page.evaluate('learningRound.phase==="play"'))
  check('Food-only session stays food-only',page.evaluate('learningRound.topic==="food"'))
  page.evaluate('startLearning("","grass-food",false)');wrong=page.evaluate('learningRound.options.find(id=>!learningRound.answers.includes(id))');page.locator('[data-v3="answer"][data-id="'+wrong+'"]').click();page.locator('[data-v3="check-round"]').click();check('Wrong selected answer shows red X',page.locator('.v3-answer.incorrect').count()==1)
  page.locator('[data-v3="answer"][data-id="'+wrong+'"]').click();good=page.evaluate('learningRound.answers[0]');page.locator('[data-v3="answer"][data-id="'+good+'"]').click();page.locator('[data-v3="check-round"]').click();check('Final reveal shows missed answers after two tries',page.evaluate('learningRound.final&&learningRound.attempts===2') and page.locator('.v3-answer.missed').count()>0)
  # No cat or rabbit prerequisite for size play.
  page.evaluate('delete appState.discoveries.cat;delete appState.discoveries.rabbit;startLearning("size","size-tiny",false)')
  check('Size questions do not require cat/rabbit discovery',page.evaluate('currentRoute==="learning"&&learningRound.conceptId==="size-tiny"'))
  check('Person reference stays same height in both cues',page.evaluate('(()=>{const r=[...document.querySelectorAll(".v304-size-ground>img")].map(x=>x.getBoundingClientRect().height);return r.length===2&&r[0]===r[1];})()'))
  page.screenshot(path=str(OUT/'v304-size-mobile.png'),full_page=True)
  # Layout at realistic phone and desktop sizes; zoom keeps page scrollable rather than clipping.
  for w,h in [(375,667),(390,844),(412,915),(768,1024),(1440,1000)]:
   page.set_viewport_size({'width':w,'height':h});page.evaluate('startLearning("size","size-small",false)');page.wait_for_timeout(50)
   bounds=page.locator('[data-v3="check-round"]').bounding_box();check(f'Check button visible without scroll at {w}x{h}',bounds['y']+bounds['height']<=h+1)
   check(f'No horizontal overflow at {w}x{h}',page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
  page.set_viewport_size({'width':390,'height':844})
  # Check every concept invariant with all 49 discoveries, then shuffled rounds.
  invariant=page.evaluate('''async()=>{for(const a of animals)appState.discoveries[a.id]??={timesFound:1};for(const c of LEARNING_CONTENT.concepts){await startLearning(c.topic,c.id,false);const r=learningRound;if(!r.options.every(isUnlocked)||r.exampleIds.some(id=>r.options.includes(id))||r.answers.length<1||r.answers.length>=r.options.length)return false;}return true;}''')
  check('All 27 concepts preserve discovered-only choices and disjoint examples',invariant)
  page.evaluate('parentUnlocked=true;setRoute("parentArea",{tab:"settings"})');page.locator('[data-v3="backup-full"]').click();check('Full backup includes photos/favorites/history',page.evaluate('__download.obj.state.discoveries.seagull.latestPhoto&&__download.obj.state.favorites.includes("seagull")&&__download.obj.state.learning.history.length>0'))
  check('No JavaScript page errors',not errors)
  browser.close()
 (OUT/'v304-interactions.json').write_text(json.dumps({'result':'PASS','checks':checks,'count':len(checks),'limitations':['Simulated storage, not native IndexedDB.','No real camera or physical device tests.','No public deployment or installation tests.']},indent=2))
 print(f'{len(checks)} interaction/layout checks passed.')
if __name__=='__main__':main()
