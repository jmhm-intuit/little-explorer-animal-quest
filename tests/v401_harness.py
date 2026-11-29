"""DOM harness with explicit simulated localStorage and crypto backend.
Production JS still performs validation and uses the same support/security logic.
Real WebCrypto is tested separately by privacy-model.test.cjs.
No claims about device IndexedDB, installation or offline workers.
"""
from pathlib import Path
import base64,json,mimetypes,re,hashlib
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'test-results';OUT.mkdir(exist_ok=True)
def bootstrap(page):
 html=(ROOT/'index.html').read_text();scripts=re.findall(r'<script defer src="\./([^\"]+)"',html)
 code='\n'.join((ROOT/f).read_text() for f in scripts if not f.endswith('boot.js'))
 styles='\n'.join((ROOT/f).read_text() for f in re.findall(r'<link rel="stylesheet" href="\./([^\"]+)"',html))
 images={'./'+p.relative_to(ROOT).as_posix():'data:'+str(mimetypes.guess_type(p.name)[0])+';base64,'+base64.b64encode(p.read_bytes()).decode() for d in ['assets','icons'] for p in (ROOT/d).rglob('*') if p.suffix in ['.webp','.png']}
 page.expose_function('__derivePBKDF',lambda secret,salt,iterations: list(hashlib.pbkdf2_hmac('sha256',bytes(secret),bytes(salt),iterations,32)))
 page.set_content('<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+styles+'</style></head><body><div id="app"></div></body></html>')
 page.evaluate('''()=>{
 window.__store={};window.__failSave=false;window.__failRemove=false;
 const storage={getItem:k=>Object.hasOwn(__store,k)?__store[k]:null,setItem:(k,v)=>{if(__failSave)throw Error('SIMULATED_SAVE_FAILURE');__store[k]=String(v);},removeItem:k=>{if(__failRemove)throw Error('SIMULATED_REMOVE_FAILURE');delete __store[k];},key:i=>Object.keys(__store)[i]||null,get length(){return Object.keys(__store).length}};
 Object.defineProperty(window,'localStorage',{value:storage,configurable:true});Object.defineProperty(window,'sessionStorage',{value:storage,configurable:true});
 Object.defineProperty(window.crypto,'subtle',{configurable:true,value:{importKey:async(format,data)=>Array.from(data),deriveBits:async(params,key)=>new Uint8Array(await __derivePBKDF(key,Array.from(params.salt),params.iterations)).buffer}});
 Object.defineProperty(window,'BroadcastChannel',{value:undefined,configurable:true});
 }''')
 page.add_script_tag(content=code)
 page.evaluate('''mapping=>{
 window.__images=mapping;
 openDb=async()=>null;loadAnimals=async()=>window.ANIMALS_DATA;setupServiceWorker=async()=>{};
 downloadJson=(obj,filename)=>{window.__download={obj,filename};};
 const raw=shell;shell=html=>{raw(html);document.querySelectorAll('img[src]').forEach(img=>{const v=__images[img.getAttribute('src')];if(v)img.src=v;});};
 const rawDialog=openV3Dialog;openV3Dialog=(html,label)=>{rawDialog(html,label);document.querySelectorAll('dialog img[src]').forEach(img=>{const v=__images[img.getAttribute('src')];if(v)img.src=v;});};
 }''',images)
 # Test harness has no BroadcastChannel; production branch checks existence + function.
 page.evaluate('init()');page.wait_for_selector('.v3-home')
 return images
