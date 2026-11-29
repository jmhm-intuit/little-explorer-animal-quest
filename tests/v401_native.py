#!/usr/bin/env python3
"""Run on a machine with normal local browser navigation. REAL IndexedDB and WebCrypto.
No journal/state/crypto mock. Temporary profile; never the user's journal.
"""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
import threading,shutil,json
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
checks=[]
def check(name,ok):
 assert ok,name;checks.append(name);print('PASS',name,flush=True)
def main():
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(executable_path=shutil.which('chromium') or None,headless=True,args=['--no-sandbox']);context=browser.new_context();p=context.new_page()
   url='http://127.0.0.1:'+str(server.server_port)+'/'
   p.goto(url,wait_until='networkidle');expect(p.locator('.v3-home')).to_be_visible()
   check('Real IndexedDB and WebCrypto available',p.evaluate('db instanceof IDBDatabase&&!!crypto.subtle&&privacyReady'))
   p.evaluate('setRoute("parent",{tab:"security"})');p.locator('input[name="answer"]').fill(str(p.evaluate('parentChallenge.answer')));p.locator('[data-submit="parentGate"] [type="submit"]').click()
   p.locator('[data-private-action="setup-pin"]').click();f=p.locator('[data-private-form="pin-prepare"]');f.locator('[name="pin"]').fill('159357');f.locator('[name="repeat"]').fill('159357');f.locator('[type="submit"]').click();expect(p.locator('#recoveryKey')).to_be_visible()
   p.locator('[data-private-form="pin-save"] [name="saved"]').check();p.locator('[data-private-form="pin-save"] [type="submit"]').click();p.wait_for_function('!!parentPINRecord&&!privacyBusy')
   check('PIN persisted in native store',p.evaluate('async()=>!!(await readPrivacyKey(PRIVACY_KEYS.pin))'))
   p.evaluate('setRoute("parentArea",{tab:"feedback"})');p.locator('[name="summary"]').fill('Native storage test report');p.locator('[data-private-action="save-report"]').click();p.wait_for_function('supportSavedRevision===supportRevision')
   p.evaluate('''async()=>{await transactState(s=>{s.profile={name:'TEST'};s.discoveries.dog={animalId:'dog',timesFound:1,latestPhoto:null};});await dbSet('animalQuestState-pre-v3-backup',{old:'test snapshot'});}''')
   p.reload(wait_until='networkidle');p.wait_for_function('privacyReady');check('Native reload retains journal and report but relocks',p.evaluate('!!appState.discoveries.dog&&supportDraft.summary==="Native storage test report"&&!parentUnlocked'))
   second=context.new_page();second.goto(url,wait_until='networkidle');second.wait_for_function('privacyReady')
   p.evaluate('setRoute("parent",{tab:"privacy"})');f=p.locator('[data-private-form="unlock"]');f.locator('[name="pin"]').fill('159357');f.locator('[type="submit"]').click();p.wait_for_function('parentUnlocked')
   p.locator('[data-private-action="request-erase"]').click();f=p.locator('[data-private-form="erase"]');f.locator('[name="pin"]').fill('159357');f.locator('[name="confirm"]').fill('DELETE');f.locator('[name="ack"]').check();f.locator('[type="submit"]').click();p.wait_for_function('!parentPINRecord&&!privacyBusy')
   check('IDB erased except nonpersonal erasure marker',p.evaluate('''()=>new Promise((res,rej)=>{const r=db.transaction(STORE_NAME).objectStore(STORE_NAME).getAllKeys();r.onsuccess=()=>res(r.result.length===1&&r.result[0]===PRIVACY_KEYS.epoch);r.onerror=()=>rej(r.error);})'''))
   second.wait_for_function('privacyRevoked&&journalFrozen');check('Second real tab cannot restore old journal',second.evaluate('appState.profile===null'))
   p.reload(wait_until='networkidle');p.wait_for_function('privacyReady');check('Empty journal remains after native reload',p.evaluate('completion().found===0&&!parentPINRecord&&supportDraft.summary===""'))
   # Offline cached privacy notice and app are checked only if worker is installed.
   p.wait_for_function('navigator.serviceWorker.controller!==null',timeout=60000);context.set_offline(True)
   p.goto(url+'privacy.html');check('Public policy can open from offline cache','Privacy policy' in p.title());p.goto(url);expect(p.locator('.v3-home')).to_be_visible();check('Core app opens offline after cache installation',True)
   browser.close()
 finally:server.shutdown()
 (ROOT/'test-results/v401-native.json').write_text(json.dumps({'checks':checks,'backend':'native IndexedDB and browser WebCrypto','status':'PASS'},indent=2))
if __name__=='__main__':main()
