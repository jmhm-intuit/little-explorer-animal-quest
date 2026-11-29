#!/usr/bin/env python3
"""Focused erasure-failure simulation. Does not assert native-IDB atomicity."""
import shutil,json
from playwright.sync_api import sync_playwright
from v401_harness import bootstrap,OUT
checks=[]
def check(name,ok):
 assert ok,name;checks.append(name);print('PASS',name,flush=True)
def main():
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=shutil.which('chromium'),headless=True,args=['--no-sandbox'])
  p=b.new_page();p.on('dialog',lambda d:d.accept());bootstrap(p)
  p.evaluate('''async()=>{const a=await AQParentSecurity.create('159357');await dbSet(PRIVACY_KEYS.pin,a.record);parentPINRecord=a.record;parentUnlocked=true;await transactState(s=>{s.profile={name:'TEST_ONLY'};s.discoveries.cat={animalId:'cat',timesFound:1};});}''')
  before=p.evaluate('localStorage.getItem(STATE_KEY)')
  p.evaluate('__failRemove=true')
  try:p.evaluate('eraseAppData()')
  except Exception:pass
  check('Erasure refused before removal leaves saved journal unchanged',p.evaluate('localStorage.getItem(STATE_KEY)')==before)
  check('Refused erasure does not falsely show an empty journal',p.evaluate('appState.profile.name==="TEST_ONLY"&&!privacyRevoked'))
  p.evaluate('''()=>{__failRemove=false;const remove=localStorage.removeItem;let n=0;localStorage.removeItem=k=>{n++;if(n===2)throw Error('SIMULATED_PARTIAL_REMOVE');remove(k);};}''')
  try:p.evaluate('eraseAppData()')
  except Exception:pass
  check('Partial fallback erasure freezes future writes',p.evaluate('privacyRevoked&&journalFrozen'))
  check('Partial erasure is explicitly not reported as success','Erasure needs another check' in p.locator('h1').inner_text())
  old=p.evaluate('localStorage.getItem(STATE_KEY)')
  try:p.evaluate('transactState(s=>s.profile={name:"RESURRECT"})')
  except Exception:pass
  check('A later save cannot resurrect the pre-erasure state',p.evaluate('localStorage.getItem(STATE_KEY)')==old)
  b.close()
 (OUT/'v401-erase-failures.json').write_text(json.dumps({'passed':checks,'backend':'simulated localStorage failure paths'},indent=2))
if __name__=='__main__':main()
