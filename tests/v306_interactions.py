#!/usr/bin/env python3
"""v3.06 behavior and visual checks. Real DOM; simulated kv persistence.
No private journal data, external network, or fake discoveries in release data.
Run v306_regression.py separately for the inherited discovery/parent workflows.
"""
from ui_harness import bootstrap,ROOT,OUT
from playwright.sync_api import sync_playwright,expect
import json,os,shutil

def main():
 checks=[]
 def check(name,ok=True):
  assert ok,name
  checks.append(name);print('PASS: '+name,flush=True)
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
  page=b.new_page(viewport={'width':390,'height':844});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  bootstrap(page)
  check('Fresh v3.06 has 50 animals and no automatic discoveries',page.evaluate('APP_VERSION==="v3.06"&&completion().total===50&&completion().found===0'))
  check('Baseline IDs and database identifiers retained',page.evaluate('DB_NAME==="little-explorer-animal-quest-db"&&STATE_KEY==="animalQuestState"'))
  check('Seagull guide corrected; uncertain size not assessed',page.evaluate('getAnimal("seagull").size==="Small"&&!getAnimal("seagull").sizeLearning.eligible'))
  check('All four v3 additions have source-backed review metadata',page.evaluate('["seagull","pelican","crab","owl"].every(id=>getAnimal(id).contentReview?.version==="v3.06"&&getAnimal(id).sources.length>=2)'))
  check('Owl small-mammal food does not fall back to plant bowl',page.evaluate('cardFoods(getAnimal("owl"))[0].icon==="food-small-mammals"'))
  page.evaluate('''async()=>{for(const a of animals)appState.discoveries[a.id]={animalId:a.id,timesFound:1,firstDiscoveredAt:'2026-11-01'};await saveState();}''')
  check('Ambiguous animals absent from ALL size matches and contrasts',page.evaluate('LEARNING_CONTENT.concepts.filter(c=>c.topic==="size").every(c=>!["seagull","pelican","crab","owl","duck","chicken"].some(id=>c.matches.includes(id)||c.contrasts.includes(id)))'))
  check('Size lists and eligibility fields agree',page.evaluate('LEARNING_CONTENT.concepts.filter(c=>c.topic==="size").every(c=>c.matches.every(id=>isSizeAssessmentAnimal(id,c.sizeBand))&&c.contrasts.every(id=>isSizeAssessmentAnimal(id)&&!isSizeAssessmentAnimal(id,c.sizeBand)))'))
  check('Birds and crab have explicit correct broad-group membership',page.evaluate('''LEARNING_CONTENT.concepts.filter(c=>c.id.startsWith('group-')).every(c=>['seagull','pelican','crab','owl'].every(id=>{const expected={'group-birds':'Bird','group-mammals':'Mammal','group-reptiles':'Reptile','group-insects':'Insect'}[c.id]===getAnimal(id).animalClass;return expected?c.matches.includes(id)&&!c.contrasts.includes(id):c.contrasts.includes(id)&&!c.matches.includes(id);}))'''))
  # Runtime guard is independent of the content file; stale/accidental list entries cannot leak into size rounds.
  check('Runtime guard rejects accidentally stale size membership',page.evaluate('''(()=>{const c={...conceptById('size-medium'),matches:['seagull','goat'],contrasts:['duck','parakeet']};const p=conceptPool(c);return p.positive.join()==='goat'&&p.negative.join()==='parakeet';})()'''))
  page.evaluate('startLearning("size","size-medium")')
  check('Full size strip renders exactly five ordered bands',page.locator('.v306-size-cell').evaluate_all('(es)=>es.map(e=>e.dataset.sizeBand)')==['tiny','small','medium','big','huge'])
  check('Only requested band highlighted',page.locator('.v306-size-cell.is-target').count()==1 and page.locator('.v306-size-cell.is-target').get_attribute('data-size-band')=='medium')
  check('One fixed explorer reference and linked tiny inset',page.locator('.v306-person-reference img').count()==1 and page.locator('.v306-tiny-link').count()==1)
  check('Block extents increase monotonically, not normalized to same size',page.evaluate('(()=>{const a=[...document.querySelectorAll(".v306-size-block")].map(x=>x.getBoundingClientRect().height);return a.every((n,i)=>!i||n>a[i-1]);})()'))
  for cid in ['group-mammals','group-birds','group-reptiles']:
   page.evaluate('id=>startLearning("family",id)',cid)
   check(cid+' uses specific group cue plus independent examples',page.locator('.v306-group-clue').count()==1 and page.evaluate('learningRound.exampleIds.every(id=>!learningRound.options.includes(id))'))
   if cid=='group-mammals':
    check('Milk cue is about babies, and its pictured deer is not an answer',"Babies drink mother's milk" in page.locator('.v306-group-clue').inner_text() and page.evaluate('!learningRound.options.includes("deer")'))
    page.screenshot(path=str(OUT/'v306-mammals-final.png'),full_page=True)
   if cid=='group-birds':
    check('Bird cue uses feather AND egg',page.locator('.v306-group-clue').inner_text()=='Feathers + eggs')
   if cid=='group-reptiles':
    check('Primary reptile cue is scales, not universally egg-laying',page.locator('.v306-group-clue').inner_text()=='Scaly skin')
    page.locator('[data-v3="round-hint"]').click()
    check('Reptile help explicitly qualifies egg clue',"SOME reptiles" in page.locator('dialog').inner_text() and page.locator('dialog .v306-group-clue').inner_text()=='Scales; some lay eggs')
    page.locator('[data-v3="close-dialog"]').first.click()
  page.evaluate('startLearning("food","fish-food")')
  check('Fish question visibly places the fish inside a food bowl',page.locator('.v304-question .v306-bowl').count()==1 and page.locator('.v304-question .v306-food-in-bowl').count()==1)
  page.screenshot(path=str(OUT/'v306-fish-final.png'),full_page=True)
  page.evaluate('startLearning("food","nectar-food")')
  check('Nectar stays in flower rather than feeding bowl',page.locator('.v304-question .v306-nectar-cue').count()==1 and page.locator('.v304-question .v306-bowl').count()==0)
  page.evaluate('startLearning("food","grass-food")')
  r=page.evaluate('({answers:learningRound.answers,options:learningRound.options})');n=len(r['answers']);right=r['answers'][0];wrong=next(x for x in r['options'] if x not in r['answers'])
  check('Expected answer count visible before any pick',page.locator('.v305-empty-pick').count()==n and page.locator('.v306-answer-guide').get_attribute('data-expected')==str(n))
  page.locator('.v3-options [data-id="'+right+'"]').click()
  check('Correct ungraded pick fills neutral slot, no correctness exposed',page.locator('.v305-pick.picked').count()==1 and page.locator('.v305-pick.correct,.v3-answer.correct').count()==0 and page.locator('.v305-empty-pick').count()==n-1)
  page.locator('.v3-options [data-id="'+right+'"]').click();page.locator('.v3-options [data-id="'+wrong+'"]').click()
  check('Wrong ungraded pick fills identical neutral slot',page.locator('.v305-pick.picked').count()==1 and page.locator('.v305-pick.incorrect,.v3-answer.incorrect').count()==0 and page.locator('.v305-empty-pick').count()==n-1)
  page.locator('.v305-pick[data-id="'+wrong+'"]').click()
  check('Deselect restores empty slot immediately',page.locator('.v305-empty-pick').count()==n)
  for id in r['options']:
   page.locator('.v3-options [data-id="'+id+'"]').click()
  check('Excess picks show count warning, never truncate or pre-grade',page.locator('.v306-overflow').is_visible() and page.locator('.v305-pick').count()==len(r['options']) and page.locator('.v305-pick.correct,.v305-pick.incorrect').count()==0)
  page.set_viewport_size({'width':320,'height':640});page.wait_for_timeout(70)
  q=page.locator('[data-v3="check-round"]').bounding_box()
  check('Overflow tray keeps Check accessible on small phone',q['y']+q['height']<=641)
  page.set_viewport_size({'width':390,'height':844})
  page.evaluate('startLearning("food","grass-food")');r=page.evaluate('({answers:learningRound.answers,options:learningRound.options})');n=len(r['answers'])
  page.locator('.v3-options [data-id="'+r['answers'][0]+'"]').click();page.locator('[data-v3="check-round"]').click()
  check('One correct first try: green one, empty remainder, no red or reveal',page.locator('.v3-answer.correct').count()==1 and page.locator('.v305-empty-pick').count()==n-1 and page.locator('.incorrect,.v3-answer.missed').count()==0)
  page.screenshot(path=str(OUT/'v306-count-partial.png'),full_page=True)
  page.evaluate('checkLearningRound()');check('Double check cannot consume next attempt',page.evaluate('learningRound.attempts===1'))
  for id in r['answers'][1:]:page.locator('.v3-options [data-id="'+id+'"]').click()
  page.locator('[data-v3="check-round"]').click()
  check('Second try complete; all slots filled correctly',page.evaluate('learningRound.final&&learningRound.success&&learningRound.attempts===2') and page.locator('.v305-empty-pick').count()==0)
  check('New results record rule revision without wiping earlier history',page.evaluate('appState.learning.history.at(-1).appVersion==="v3.06"&&appState.learning.history.at(-1).contentRevision'))
  # All concepts work and no size-assessment exclusions are accidentally pulled in.
  result=page.evaluate('''async()=>{for(const c of LEARNING_CONTENT.concepts){await startLearning(c.topic,c.id);const r=learningRound;if(r.conceptId!==c.id||r.answers.length<1||r.answers.length>=r.options.length||!r.options.every(isUnlocked)||r.exampleIds.some(id=>r.options.includes(id))||c.topic==='size'&&!r.options.every(id=>isSizeAssessmentAnimal(id))||c.cueAnimalIds?.some(id=>r.options.includes(id)))return c.id;}return 'ok';}''')
  check('All 27 concepts: valid positives, negatives, discovery and non-matching examples',result=='ok')
  for w,h in [(320,640),(360,740),(375,667),(390,844),(412,915),(768,1024),(1440,1000),(844,390)]:
   page.set_viewport_size({'width':w,'height':h})
   for cid in ['size-small','fish-food','group-mammals','group-reptiles']:
    page.evaluate('id=>startLearning("",id)',cid);page.wait_for_timeout(25)
    box=page.locator('[data-v3="check-round"]').bounding_box()
    check(f'{cid}: Check visible {w}x{h}',box['y']+box['height']<=h+1)
    check(f'{cid}: no horizontal overflow {w}x{h}',page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
    check(f'{cid}: no marker clipped by long label {w}x{h}',page.evaluate('''[...document.querySelectorAll('.v305-selection-strip')].every(e=>{const r=e.getBoundingClientRect(),m=e.querySelector('.v3-answer-marker').getBoundingClientRect();return m.right<=r.right+1&&m.left>=r.left;})'''))
   if w==844:page.screenshot(path=str(OUT/'v306-landscape-final.png'),full_page=True)
  page.set_viewport_size({'width':390,'height':844})
  page.evaluate('''()=>{window.__fullDiscoveries=appState.discoveries;appState.discoveries=Object.fromEntries(['seagull','horse','cow'].map(id=>[id,{animalId:id,timesFound:1}]));}''')
  page.evaluate('startLearning("food","fish-food")');expect(page.locator('.choices-3')).to_be_visible()
  check('Small collection still gets three meaningful answer choices',page.locator('.v3-options .v3-answer').count()==3)
  check('Three-answer board no longer stretches into extreme tall cards',page.locator('.v3-options').bounding_box()['height']<=346)
  page.screenshot(path=str(OUT/'v306-three-options.png'),full_page=True)
  page.evaluate('appState.discoveries=__fullDiscoveries;setRoute("detail",{id:"seagull",tab:"size"})')
  check('Unscored Seagull size panel does not imply a measured correct band',page.locator('.v306-size-cell.is-target').count()==0 and 'not graded' in page.locator('.v3-attribute-panel').inner_text())
  page.locator('.v306-data-note summary').click();check('Seagull measurement context separates length from height', '56-66 cm' in page.locator('.v306-data-note').inner_text() and 'not standing height' in page.locator('.v306-data-note').inner_text())
  page.evaluate('setRoute("detail",{id:"owl",tab:"food"})')
  check('Animal card food panel reuses feeding context',page.locator('.v3-attribute-panel .v306-bowl').count()==1)
  page.evaluate('setRoute("home")')
  check('Home footer reports new version and actual release date','v3.06' in page.locator('.v3-footer').inner_text() and '2026-11-27' in page.locator('.v3-footer').inner_text())
  check('No uncaught JavaScript errors',not errors)
  b.close()
 (OUT/'v306-interactions.json').write_text(json.dumps({'result':'PASS','count':len(checks),'checks':checks,'limitations':['Isolated Chromium, simulated kv persistence; not native IndexedDB.','No physical devices, cameras, installed-PWA or live-host testing.']},indent=2)+'\n')
 print(f'{len(checks)} new behavior/layout checks passed.')
if __name__=='__main__':main()
