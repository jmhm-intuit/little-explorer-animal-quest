#!/usr/bin/env python3
import json,shutil
from playwright.sync_api import sync_playwright,expect
from v401_harness import bootstrap,ROOT,OUT
checks=[]
def check(name,result=True):
 assert result,name
 checks.append(name);print('PASS',name,flush=True)
def wait(page):
 page.wait_for_function('!privacyBusy');page.evaluate('async()=>{await stateWriteTail;await supportWriteTail;}')
def initial_parent(page,tab='feedback'):
 page.evaluate('tab=>setRoute("parent",{tab})',tab)
 f=page.locator('form[data-submit="parentGate"]');expect(f).to_be_visible();f.locator('[name="answer"]').fill(str(page.evaluate('parentChallenge.answer')));f.locator('[type="submit"]').click()
 expect(page.locator('.parent-panel-v203')).to_be_visible()
def unlock(page,pin='159357',tab='feedback'):
 page.evaluate('tab=>setRoute("parent",{tab})',tab)
 f=page.locator('[data-private-form="unlock"]');expect(f).to_be_visible();f.locator('[name="pin"]').fill(pin);f.locator('[type="submit"]').click();wait(page)
 expect(page.locator('.parent-panel-v203')).to_be_visible()
def choose(page,tab):page.evaluate('tab=>setRoute("parentArea",{tab})',tab)
def main():
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=shutil.which('chromium'),headless=True,args=['--no-sandbox']);p=b.new_page(viewport={'width':390,'height':844});p.set_default_timeout(12000)
  errs=[];p.on('pageerror',lambda e:errs.append(str(e)));p.on('dialog',lambda d:d.accept());bootstrap(p)
  check('App boots with v4.01 and unchanged 50 animals',p.evaluate('APP_VERSION==="v4.01"&&animals.length===50&&privacyReady'))
  p.locator('footer [data-route="privacy"]').click();check('Privacy notice is readable before parent unlock',p.locator('h1').inner_text()=='Privacy & data' and not p.evaluate('parentUnlocked'))
  check('Incomplete publisher/support configuration is explicit', 'Pre-release notice' in p.locator('#main-content').inner_text())
  p.evaluate('setRoute("home")');p.locator('.v305-home-feedback').click();check('Home report shortcut remains adult-gated',p.locator('[data-submit="parentGate"]').count()==1)
  initial_parent(p)
  check('All three report types available',p.locator('[data-report-type]').count()==3)
  check('No automatic photos or attachments requested',p.locator('#supportForm input[type="file"]').count()==0)
  p.locator('[name="summary"]').fill('The Check button did not respond.');p.locator('.v401-more summary').click();p.locator('[name="experienceParent"]').fill('I needed a clearer explanation.');p.wait_for_timeout(650);wait(p)
  check('Draft saves locally as typed',p.evaluate('JSON.parse(localStorage.getItem(PRIVACY_KEYS.report)).summary')=='The Check button did not respond.')
  check('Journal state excludes separate feedback draft',p.evaluate('!JSON.stringify(appState).includes("The Check button")'))
  p.locator('#supportForm [type="submit"]').click();wait(p)
  check('Report export requires creating PIN first',p.locator('[data-private-action="setup-pin"]').count()==1 and p.locator('#reportPreviewText').count()==0)
  p.locator('[data-private-action="setup-pin"]').click();f=p.locator('[data-private-form="pin-prepare"]');f.locator('[name="pin"]').fill('159357');f.locator('[name="repeat"]').fill('159357');f.locator('[type="submit"]').click();wait(p)
  recovery=p.locator('#recoveryKey').inner_text();check('Recovery key displayed before persistence',not p.evaluate('!!parentPINRecord'))
  f=p.locator('[data-private-form="pin-save"]');f.locator('[name="saved"]').check();f.locator('[type="submit"]').click();wait(p)
  check('PIN saved only after recovery acknowledgement',p.evaluate('!!parentPINRecord&&parentUnlocked'))
  saved=p.evaluate('localStorage.getItem(PRIVACY_KEYS.pin)');check('No plaintext PIN/recovery in credential record','159357' not in saved and recovery.replace('-','') not in saved)
  choose(p,'feedback');check('Prior draft survives PIN setup',p.locator('[name="summary"]').input_value()=='The Check button did not respond.')
  p.locator('.v401-more summary').click();p.locator('[name="includeTechnical"]').check();p.locator('#supportForm [type="submit"]').click();wait(p)
  report=p.locator('#reportPreviewText').input_value();check('Full preview contains approved technical fields','v4.01' in report and 'Build:' in report)
  check('Email action disabled without owner-supplied support address',p.locator('[data-private-action="email-report"]').is_disabled())
  check('Preview adds no child profile/photo/history',not any(x in report for x in ['data:image','Discoveries:','Quiz history:','Avatar:']))
  p.locator('[data-private-action="copy-report"]').click();check('Copy needs explicit review acknowledgement','Review the report' in p.locator('#v401-message').inner_text())
  p.locator('#supportReviewed').check();p.locator('[data-private-action="copy-report"]').click();p.wait_for_timeout(100)
  check('Clipboard unavailable has a selection fallback', 'selected' in p.locator('#v401-message').inner_text().lower() or 'copied' in p.locator('#v401-message').inner_text().lower())
  p.screenshot(path=str(OUT/'v401-report-preview.png'),full_page=False)
  p.evaluate('closeV3Dialog()');p.locator('[data-report-type="fact"]').click();wait(p)
  check('Fact concern uses baseline catalog selector',p.locator('[name="animalId"] option').count()==51)
  p.locator('[name="animalId"]').select_option('owl');p.locator('[name="statement"]').fill('Please review this animal fact.');p.locator('[name="summary"]').fill('I think this needs checking.');p.locator('#supportForm [type="submit"]').click();wait(p)
  check('Fact report includes catalog animal without photo','Owl' in p.locator('#reportPreviewText').input_value())
  p.evaluate('closeV3Dialog();setRoute("home")');check('Child navigation relocks adult access',not p.evaluate('parentUnlocked'))
  p.evaluate('setRoute("parent",{tab:"feedback"})');check('Configured PIN replaces arithmetic gate',p.locator('[data-private-form="unlock"]').count()==1 and p.locator('[data-submit="parentGate"]').count()==0)
  f=p.locator('[data-private-form="unlock"]');f.locator('[name="pin"]').fill('000000');f.locator('[type="submit"]').click();wait(p);check('Wrong PIN leaves parent locked',not p.evaluate('parentUnlocked'))
  unlock(p);check('Correct PIN restores report draft',p.locator('[name="summary"]').input_value()=='I think this needs checking.')
  # Failed report write does not leak into the journal and old draft survives.
  p.evaluate('__failSave=true');p.locator('[name="summary"]').fill('Unsaved updated report');p.locator('[data-private-action="save-report"]').click();p.wait_for_timeout(500)
  check('Draft save failure is explicit', 'could not be saved' in p.locator('#supportSaveStatus').inner_text() or 'SIMULATED' in p.locator('.toast').inner_text())
  check('Failed report save keeps previously persisted draft',p.evaluate('JSON.parse(localStorage.getItem(PRIVACY_KEYS.report)).summary')=='I think this needs checking.')
  p.evaluate('__failSave=false');p.locator('[data-private-action="save-report"]').click();wait(p)
  p.evaluate('relockParent("background")');check('Background hides parent controls and preview',not p.evaluate('parentUnlocked') and p.locator('#supportForm').count()==0 and p.locator('dialog').count()==0)
  unlock(p);check('Draft returns after interruption',p.locator('[name="summary"]').input_value()=='Unsaved updated report')
  # Put synthetic journal data in; backup must omit support/security.
  p.evaluate('''async()=>{await transactState(s=>{s.profile={name:'TEST EXPLORER'};s.discoveries.dog={animalId:'dog',timesFound:2,latestPhoto:null,firstDiscoveredAt:'2026-01-01'};s.favorites=['dog'];s.companionId='dog';});}''')
  choose(p,'settings');p.locator('[data-v3="backup-full"]').click();wait(p)
  backup=p.evaluate('__download.obj');check('Full journal backup excludes parent credentials and support draft', 'pinHash' not in json.dumps(backup) and 'Unsaved updated report' not in json.dumps(backup) and backup['state']['profile']['name']=='TEST EXPLORER')
  # Legacy deletion is now PIN-gated, remains staged, and preserves public artwork.
  p.evaluate('setRoute("detail",{id:"dog"});requestDeleteDiscovery("dog")')
  f=p.locator('[data-private-form="delete-one"]');expect(f).to_be_visible()
  check('Card deletion uses PIN rather than old arithmetic',f.locator('[name="pin"]').count()==1 and p.locator('#deleteGate').count()==0)
  f.locator('[name="pin"]').fill('159357');f.locator('[type="submit"]').click();wait(p)
  check('PIN-confirmed deletion removes discovery but keeps animal',p.evaluate('!appState.discoveries.dog&&!!getAnimal("dog")'))
  p.evaluate('''async()=>{await transactState(s=>{s.discoveries.dog={animalId:'dog',timesFound:2,latestPhoto:null};s.favorites=['dog'];s.companionId='dog';});}''')
  # Continue to check normal multi-animal play without exposing parent/report records.
  p.evaluate('''async()=>{await transactState(s=>{for(const id of ['ant','cricket','rabbit','cat','cow','horse','pigeon','hummingbird'])s.discoveries[id]={animalId:id,timesFound:1,latestPhoto:null};});await startLearning();}''')
  check('Existing game still produces several choices',p.evaluate('learningRound.options.length>=3&&learningRound.answers.length>=1'))
  check('Report draft and credentials are not part of quiz snapshot',p.evaluate('!JSON.stringify(learningRound).includes("pinHash")&&!JSON.stringify(learningRound).includes("Unsaved updated report")'))
  p.evaluate('setRoute("home")')
  # Forgot PIN recovers only using key and rotates it, without dropping journal data.
  p.evaluate('setRoute("home");setRoute("parent",{tab:"security"})');p.locator('[data-private-action="recover-pin"]').click();f=p.locator('[data-private-form="pin-prepare"]');f.locator('[name="current"]').fill(recovery);f.locator('[name="pin"]').fill('951753');f.locator('[name="repeat"]').fill('951753');f.locator('[type="submit"]').click();wait(p)
  recovery2=p.locator('#recoveryKey').inner_text();f=p.locator('[data-private-form="pin-save"]');f.locator('[name="saved"]').check();f.locator('[type="submit"]').click();wait(p)
  check('Recovery rotates key and preserves journal',recovery!=recovery2 and p.evaluate('appState.discoveries.dog.timesFound===2'))
  # Rollback regression: failed favorite cannot mutate journal.
  p.evaluate('setRoute("detail",{id:"dog"});__failSave=true')
  try:p.evaluate('toggleFavorite("dog")')
  except Exception:pass
  check('Failed favorite does not change persisted/in-memory record',p.evaluate('appState.favorites.includes("dog")&&JSON.parse(localStorage.getItem(STATE_KEY)).favorites.includes("dog")'))
  p.evaluate('__failSave=false');unlock(p,'951753','privacy')
  p.screenshot(path=str(OUT/'v401-privacy-storage.png'),full_page=True)
  for w,h in [(360,800),(390,844),(412,915),(844,390),(1024,768)]:
   p.set_viewport_size({'width':w,'height':h});choose(p,'feedback');check(f'Feedback has no horizontal overflow {w}x{h}',p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
  p.set_viewport_size({'width':390,'height':844});p.screenshot(path=str(OUT/'v401-feedback-form.png'),full_page=True)
  choose(p,'privacy');p.locator('[data-private-action="request-erase"]').click();p.locator('dialog [data-v3="close-dialog"]').last.click();check('Cancel complete erase leaves journal intact',p.evaluate('!!appState.discoveries.dog&&!!parentPINRecord'))
  p.evaluate('localStorage.setItem("animalQuestState-pre-v3-backup",JSON.stringify({private:"OLD_SNAPSHOT"}));localStorage.setItem("unrelated-project-key","KEEP");')
  p.locator('[data-private-action="request-erase"]').click();f=p.locator('[data-private-form="erase"]');f.locator('[name="pin"]').fill('951753');f.locator('[name="confirm"]').fill('DELETE');f.locator('[name="ack"]').check();f.locator('[type="submit"]').click();wait(p);expect(p.locator('.v3-home')).to_be_visible()
  check('Full erase empties journal and photo/profile state',p.evaluate('!appState.profile&&!Object.keys(appState.discoveries).length&&!appState.customAnimals.length&&!appState.handmadeDraft&&!appState.learning.history.length'))
  check('Full erase removes credentials, report and migration snapshots',p.evaluate('localStorage.getItem(PRIVACY_KEYS.pin)===null&&localStorage.getItem(PRIVACY_KEYS.report)===null&&localStorage.getItem("animalQuestState-pre-v3-backup")===null'))
  check('Unrelated origin storage survives erase',p.evaluate('localStorage.getItem("unrelated-project-key")==="KEEP"'))
  check('Erasure marker prevents stale current-release writes',p.evaluate('!!localStorage.getItem(PRIVACY_KEYS.epoch)'))
  check('All 50 bundled animals remain usable after erase',p.evaluate('animals.length===50&&completion().found===0'))
  # Simulate an erasure in another tab: stale write must reject and lock the UI.
  p.evaluate('localStorage.setItem(PRIVACY_KEYS.epoch,JSON.stringify("different-generation"))')
  try:p.evaluate('transactState(s=>{s.profile={name:"STALE"};})')
  except Exception:pass
  check('Other-tab epoch change blocks stale save',p.evaluate('privacyRevoked&&journalFrozen&&localStorage.getItem(STATE_KEY)===null'))
  check('Other-tab stale UI is cleared','changed in another window' in p.locator('h1').inner_text())
  check('No unhandled JavaScript errors',not errs)
  b.close()
 (OUT/'v401-interactions.json').write_text(json.dumps({'backend':'simulated localStorage and Python PBKDF2 adapter; real DOM in Chromium','count':len(checks),'passed':checks},indent=2))
 print('TOTAL',len(checks),'checks')
if __name__=='__main__':main()
