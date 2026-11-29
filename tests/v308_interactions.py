#!/usr/bin/env python3
"""v3.08 actual DOM interactions with simulated persistence; no physical-device claim."""
import json,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from ui_harness import bootstrap,ROOT,OUT
checks=[]
def check(name,condition=True):
 assert condition,name
 checks.append(name);print('PASS',name,flush=True)
def parent(page):
 page.evaluate('setRoute("parent",{tab:"play"})')
 if page.locator('form[data-submit="parentGate"]').count():
  page.locator('input[name="answer"]').fill(str(page.evaluate('parentChallenge.answer')))
  page.locator('form[data-submit="parentGate"] button[type="submit"]').click()
 expect(page.locator('.v308-limit-form')).to_be_visible()
def save_limit(page,n,enabled=True):
 parent(page);page.locator('[name="enabled"]').set_checked(enabled)
 page.locator('#v308-question-limit').fill(str(n));page.locator('.v308-limit-form button[type="submit"]').click()
 page.wait_for_function('!playControlBusy')
def solve(page,success=True):
 r=page.evaluate('learningRound');ids=r['answers'] if success else [next(i for i in r['options'] if i not in r['answers'])]
 for aid in ids:page.locator(f'.v3-answer[data-id="{aid}"]').click()
 page.locator('[data-v3="check-round"]').click();page.wait_for_function('!learningBusy')
 if not success:
  aid=ids[0];page.locator(f'.v3-answer[data-id="{aid}"]').click();page.locator(f'.v3-answer[data-id="{aid}"]').click();page.locator('[data-v3="check-round"]').click();page.wait_for_function('!learningBusy')
def main():
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=shutil.which('chromium'),headless=True,args=['--no-sandbox'])
  page=browser.new_page(viewport={'width':390,'height':844},device_scale_factor=1);page.set_default_timeout(10000)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept());bootstrap(page)
  check('v3.08 boots with the existing 50 animals',page.evaluate('APP_VERSION==="v3.08"&&animals.length===50'))
  check('Upgrading does not impose a surprise limit or import old counts',page.evaluate('!playAllowance().enabled&&playAllowance().questions===10&&playAllowance().completed===0'))
  check('Home has gated play-length shortcut',page.locator('.v308-home-parent-actions [data-tab="play"]').count()==1)
  page.locator('.v308-home-parent-actions [data-tab="play"]').click();expect(page.locator('form[data-submit="parentGate"]')).to_be_visible()
  check('Shortcut asks for adult action without enabling a cap',page.evaluate('!parentUnlocked&&!playAllowance().enabled'))
  before=page.evaluate('JSON.stringify(appState.learning.playControl)');page.evaluate('changePlayControl("extend",5)')
  check('Programmatic UI action is also parent gated',page.evaluate('JSON.stringify(appState.learning.playControl)')==before)
  parent(page);page.locator('[data-play-control="preset"][data-count="10"]').click()
  check('Presets edit the form but require Save',page.locator('[name="enabled"]').is_checked() and not page.evaluate('playAllowance().enabled'))
  page.locator('#v308-question-limit').fill('0');page.locator('.v308-limit-form button[type="submit"]').click();check('Invalid counts cannot be saved',not page.evaluate('playAllowance().enabled'))
  save_limit(page,3);check('Parent saves a custom limit',page.evaluate('playAllowance().enabled&&playAllowance().limit===3'))
  check('Saved form and visible status stay synchronized', 'Question limit is on' in page.locator('.v308-parent-status').inner_text())
  page.evaluate('document.querySelector(".toast")?.remove()')
  page.screenshot(path=str(OUT/'v308-parent-controls.png'),full_page=True)
  page.evaluate('''async()=>{await transactState(s=>{for(const a of animals)s.discoveries[a.id]={animalId:a.id,timesFound:1,firstDiscoveredAt:'2026-01-01',latestPhoto:null};});setRoute('home');}''')
  page.locator('.v3-home-action[data-v3="start"]').click();expect(page.locator('.v305-board')).to_be_visible()
  check('Leaving settings relocks adult tools',page.evaluate('!parentUnlocked'))
  check('Play shows progress against the parental count',page.locator('.v308-play-progress [role="progressbar"]').get_attribute('aria-valuemax')=='3')
  r=page.evaluate('learningRound');bad=next(i for i in r['options'] if i not in r['answers']);page.locator(f'.v3-answer[data-id="{bad}"]').click();page.locator('[data-v3="check-round"]').click();page.wait_for_function('learningRound.attempts===1')
  check('First incorrect try does not consume a completed question',page.evaluate('playAllowance().completed===0&&!learningRound.final'))
  page.evaluate('checkLearningRound()');check('Repeated check cannot use a second attempt',page.evaluate('learningRound.attempts===1'))
  page.locator(f'.v3-answer[data-id="{bad}"]').click();page.locator(f'.v3-answer[data-id="{bad}"]').click();page.locator('[data-v3="check-round"]').click();page.wait_for_function('learningRound.recorded')
  check('Two unsuccessful tries count exactly one completed question',page.evaluate('playAllowance().completed===1&&learningRound.final&&!learningRound.success'))
  first=page.evaluate('learningRound.id');page.evaluate('learningRound.recorded=false;recordLearningResult(learningRound)');page.wait_for_function('learningRound.recorded')
  check('Duplicate final submission cannot inflate allowance or history',page.evaluate('playAllowance().completed===1&&appState.learning.history.length===1'))
  page.locator('[data-v3="next-round"]').click();page.wait_for_function('!learningRound.final');solve(page)
  check('Correct question counts once as well',page.evaluate('playAllowance().completed===2'))
  page.evaluate('setRoute("home");init()');page.locator('.v3-home-action[data-v3="start"]').click();expect(page.locator('.v305-board')).to_be_visible()
  check('Reload, Home and a new question do not reset the allowance',page.evaluate('playAllowance().completed===2'))
  r=page.evaluate('learningRound');page.locator(f'.v3-answer[data-id="{r["answers"][0]}"]').click();roundid=r['id']
  page.evaluate('setRoute("journal");setRoute("home")');page.locator('.v3-home-action[data-v3="start"]').click()
  check('Leaving and resuming preserves the pending round and count',page.evaluate('learningRound.id')==roundid and page.evaluate('playAllowance().completed===2&&learningRound.selected.length===1'))
  # Finish the third question.
  r=page.evaluate('learningRound')
  for aid in r['answers'][1:]:page.locator(f'.v3-answer[data-id="{aid}"]').click()
  page.locator('[data-v3="check-round"]').click();expect(page.locator('.v308-finish')).to_be_visible()
  check('Reaching cap immediately celebrates exploration, irrespective of previous accuracy',page.locator('h1').inner_text()=='Time to keep exploring!' and page.evaluate('playAllowance().completed===3&&playAllowance().reached'))
  check('Final answer is available and no Next question button is offered',page.locator('.v308-last-result').count()==1 and page.locator('[data-v3="next-round"]').count()==0)
  page.screenshot(path=str(OUT/'v308-adventure-complete.png'),full_page=True)
  for w,h in [(360,800),(390,844),(412,915),(844,390),(1024,768)]:
   page.set_viewport_size({'width':w,'height':h});page.evaluate('renderRoute()');check(f'Completion has no horizontal overflow {w}x{h}',page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
  page.set_viewport_size({'width':390,'height':844})
  for route,params in [('home',{}),('explorerClub',{}),('learning',{}),('learningFinish',{})]:
   page.evaluate('x=>setRoute(x[0],x[1])',[route,params])
   if route=='home':page.locator('.v3-home-action[data-v3="start"]').click()
   expect(page.locator('.v308-finish')).to_be_visible()
  check('Home, learning hub, direct round route and finish route cannot bypass cap')
  page.evaluate('startLearning("food","fish-food")');expect(page.locator('.v308-finish')).to_be_visible();check('Changing topic cannot bypass cap',page.evaluate('playAllowance().completed===3'))
  page.evaluate('setRoute("home");init()');page.locator('.v3-home-action[data-v3="start"]').click();expect(page.locator('.v308-finish')).to_be_visible();check('Reached cap survives a simulated reload')
  page.locator('.v308-picture-action[data-route="journal"]').click();expect(page.locator('.v3-journal')).to_be_visible();check('Journal remains available')
  page.evaluate('setRoute("discover")');check('Discovery remains available',page.evaluate('currentRoute==="discover"'))
  parent(page);page.locator('[data-play-control="extend"][data-count="5"]').click();page.wait_for_function('playAllowance().remaining===5')
  check('One parent tap adds five genuinely available questions',page.evaluate('playAllowance().completed===3&&playAllowance().limit===8&&playAllowance().questions===3'))
  page.locator('[data-play-control="return"]').click();expect(page.locator('.v305-board')).to_be_visible();check('Parent extension resumes quiz and relocks access',page.evaluate('!parentUnlocked&&!learningRound.final'))
  page.screenshot(path=str(OUT/'v308-quiz-progress.png'),full_page=True)
  parent(page);old=page.evaluate('JSON.stringify(appState.learning.playControl)');page.evaluate('__failSave=true');page.locator('[data-play-control="extend"][data-count="5"]').click();page.wait_for_function('!playControlBusy')
  check('Failed extension preserves in-memory and persisted allowance',page.evaluate('JSON.stringify(appState.learning.playControl)')==old and page.evaluate('JSON.stringify(__kv[STATE_KEY].learning.playControl)')==old)
  page.evaluate('__failSave=false');page.locator('[data-play-control="unlimited"]').click();page.wait_for_function('!playAllowance().enabled');check('Parent can remove cap without clearing count',page.evaluate('playAllowance().completed===3'))
  page.locator('[data-play-control="return"]').click();expect(page.locator('.v305-board')).to_be_visible();solve(page)
  check('Unlimited play works and still records finished questions',page.evaluate('playAllowance().completed===4&&!playAllowance().reached'))
  save_limit(page,2);check('Lowering a limit does not reset count and is immediately enforced',page.evaluate('playAllowance().reached&&playAllowance().completed===4'))
  parent(page);hist=page.evaluate('appState.learning.history.length');disc=page.evaluate('Object.keys(appState.discoveries).length')
  page.locator('[data-play-control="restart"]').click();expect(page.locator('dialog')).to_be_visible();check('Starting fresh requires explicit parent confirmation',page.evaluate('playAllowance().completed===4'))
  page.locator('[data-play-control="confirm-restart"]').click();page.wait_for_function('playAllowance().completed===0');check('Fresh adventure preserves history and discoveries and clears bonus',page.evaluate('appState.learning.history.length')==hist and page.evaluate('Object.keys(appState.discoveries).length')==disc and page.evaluate('playAllowance().bonus===0&&learningRound===null&&playAllowance().questions===2'))
  # A failed final save must not celebrate or consume a question.
  page.locator('[data-play-control="return"]').click();expect(page.locator('.v305-board')).to_be_visible();r=page.evaluate('learningRound')
  for aid in r['answers']:page.locator(f'.v3-answer[data-id="{aid}"]').click()
  page.evaluate('__failSave=true');page.locator('[data-v3="check-round"]').click();page.wait_for_function('!learningBusy')
  check('Failed final save rolls back count, attempts and celebration',page.evaluate('playAllowance().completed===0&&learningRound.attempts===0&&!learningRound.final') and page.locator('.v308-finish').count()==0)
  page.evaluate('__failSave=false');page.locator('[data-v3="check-round"]').click();page.wait_for_function('learningRound.recorded');check('Retrying failed save records exactly once',page.evaluate('playAllowance().completed===1'))
  parent(page);page.evaluate('exportFullBackup()');page.wait_for_function('!!window.__download');backup=page.evaluate('__download.obj');check('Full backup includes settings, current allowance and count',backup['state']['learning']['playControl']['completed']==1 and backup['state']['learning']['playControl']['questions']==2)
  # Restore an explicitly reached count; restore is parent-controlled.
  backup['state']['learning']['playControl']['questions']=1
  page.evaluate('setRoute("parentArea",{tab:"settings"})');page.locator('#restoreBackupInput').set_input_files({'name':'private-full-backup.json','mimeType':'application/json','buffer':json.dumps(backup).encode()});page.wait_for_function('playAllowance().reached')
  page.locator('.v3-home-action[data-v3="start"]').click();expect(page.locator('.v308-finish')).to_be_visible();check('Restoring a backup preserves and enforces the parent limit')
  parent(page);page.evaluate('window.dispatchEvent(new Event("pagehide"))');check('Background interruption relocks play controls',page.evaluate('!parentUnlocked'))
  page.evaluate('changePlayControl("unlimited")');check('Relocked parent controls cannot change settings',page.evaluate('playAllowance().enabled'))
  check('New history includes topic and first-answer metadata for future awards',page.evaluate('appState.learning.history.every(h=>typeof h.firstAttemptCorrect==="boolean"&&typeof h.success==="boolean"&&!!h.topic)'))
  check('No uncaught JavaScript errors',not errors)
  browser.close()
 (OUT/'v308-ui-results.json').write_text(json.dumps({'result':'PASS','count':len(checks),'checks':checks,'storage':'simulated adapter; actual DOM in Chromium','fixtures':'Synthetic discoveries, not a real journal'},indent=2));print(len(checks),'UI checks passed')
if __name__=='__main__':main()
