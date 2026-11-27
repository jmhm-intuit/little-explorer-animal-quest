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

