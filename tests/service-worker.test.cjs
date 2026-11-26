/* Deterministic service-worker contract checks. No browser/storage simulation is
   reported as a native offline test. Run: node tests/service-worker.test.cjs */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const release = JSON.parse(fs.readFileSync(path.join(root, 'release.json'), 'utf8'));
const code = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
let count = 0;
function ok(name) { count++; console.log('PASS:', name); }
function worker(scope, rejectInstall=false) {
  const handlers = {}, stores = new Map(), removed = [];
  let claimed = false, skipped = false, fetched = 0, requests = [];
  const prefix = 'little-explorer::' + encodeURIComponent(new URL(scope).pathname) + '::';
  stores.set(prefix+'older',new Map());stores.set(prefix+'previous',new Map());
  stores.set('unrelated-site',new Map());
  const caches = {
    keys: async()=>[...stores.keys()],
    delete: async(name)=>{removed.push(name);return stores.delete(name);},
    open: async(name)=>{
      if(!stores.has(name))stores.set(name,new Map());const store=stores.get(name);
      return {
        addAll: async(list)=>{requests=list.map(x=>x.url);if(rejectInstall)throw Error('Missing asset');for(const r of list)store.set(r.url,{source:r.url});},
        match: async(req,opts)=>{let key=typeof req==='string'?req:req.url;if(opts?.ignoreSearch){const u=new URL(key);u.search='';key=u.href;}return store.get(key);}
      };
    }
  };
  const self = {
    registration:{scope},location:new URL(scope+'sw.js'),
    clients:{claim:async()=>{claimed=true;}},
    skipWaiting:async()=>{skipped=true;},
    addEventListener:(name,fn)=>{handlers[name]=fn;}
  };
  vm.runInNewContext(code,{self,caches,Request,URL,fetch:async req=>{fetched++;return {network:req.url};},console});
  async function run(name,event={}) {
    let result;
    handlers[name]({...event,waitUntil:p=>{result=p;},respondWith:p=>{result=p;}});
    return result ? await result : undefined;
  }
  return {run,stores,removed,prefix,get requested(){return requests;},get claimed(){return claimed;},get skipped(){return skipped;},get fetched(){return fetched;}};
}
(async()=>{
  for(const scope of ['https://test.example/','https://test.example/animal-quest/']) {
    const w=worker(scope);await w.run('install');
    assert(w.requested.length>150);
    assert(w.requested.every(x=>x.startsWith(scope)));
    assert(w.requested.includes(scope+'index.html'));
    ok(scope+' resolves all offline assets under its own scope');
    assert(!w.skipped);ok('Update does not force activation during install');
    await w.run('activate');assert(w.claimed);
    assert(w.stores.has('unrelated-site'));
    assert(w.stores.has(w.prefix+'previous'));
    assert(!w.stores.has(w.prefix+'older'));
    ok('Activation prunes only same-scope old caches and keeps previous snapshot');
    let reply;
    await w.run('message',{data:{type:'GET_BUILD'},ports:[{postMessage:m=>{reply=m;}}]});
    assert(reply.build&&reply.version===release.version);ok('Worker reports deployed build identity');
    const cached=await w.run('fetch',{request:{method:'GET',url:scope+'src/app.js?test=1'}});
    assert.equal(cached.source,scope+'src/app.js');assert.equal(w.fetched,0);
    ok('Cached source is served offline, including query strings');
    const nav=await w.run('fetch',{request:{method:'GET',mode:'navigate',url:scope+'journal'}});
    assert.equal(nav.source,scope+'index.html');ok('Offline navigation resolves to in-scope app shell');
    const external=await w.run('fetch',{request:{method:'GET',url:'https://other.example/icon.png'}});
    assert.equal(external,undefined);ok('Other origins are not intercepted');
    if(scope.endsWith('/animal-quest/')) {
      const other=await w.run('fetch',{request:{method:'GET',url:'https://test.example/another-app/index.html'}});
      assert.equal(other,undefined);ok('Another GitHub repository path is not intercepted');
    }
    await w.run('message',{data:{type:'SKIP_WAITING'}});assert(w.skipped);ok('Explicit update message activates waiting worker');
    const failed=worker(scope,true);
    await assert.rejects(()=>failed.run('install'),/Missing asset/);
    assert(failed.stores.has(failed.prefix+'previous'));
    assert.equal(failed.stores.size,3);ok('Incomplete offline download does not remove previous cache');
  }
  console.log(count+' service-worker contract checks passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
