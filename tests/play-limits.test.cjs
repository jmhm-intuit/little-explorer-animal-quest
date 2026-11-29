'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const L=require('../src/quiz-limits.js');const checks=[];let assertions=0;const now='2026-11-28T12:00:00Z';
function test(name,fn){fn();checks.push(name);console.log('PASS',name);}
function eq(a,b){assert.deepEqual(a,b);assertions++;}function ok(x){assert.ok(x);assertions++;}
const round=(id,s='play-initial',success=true,attempts=1)=>({id,final:true,playSessionId:s,success,attempts});
test('Legacy and new journals keep unlimited play, with 10 as the suggested limit',()=>{eq(L.status(undefined).enabled,false);eq(L.status(undefined).questions,10);eq(L.status(undefined).completed,0);});
test('Normalization preserves known fields and clamps malformed values safely',()=>{const s=L.normalize({questions:-5,bonus:-3,completed:-1,enabled:'true',countedRoundIds:['a','a',null]});eq(s.questions,10);eq(s.bonus,0);eq(s.completed,1);eq(s.enabled,false);eq(s.countedRoundIds,['a']);});
test('Enabling a limit is explicit; legacy learning-history totals are not reused',()=>{const s=L.configure({}, {enabled:true,questions:3},now);eq(L.status(s).remaining,3);});
test('A final two-attempt incorrect round counts once, not twice',()=>{let s=L.configure({}, {enabled:true,questions:3},now);s=L.count(s,round('r1','play-initial',false,2),now);eq(s.completed,1);eq(L.count(s,round('r1'),now),s);});
test('Incomplete questions cannot be counted',()=>assert.throws(()=>L.count({}, {id:'x',final:false},now)));
test('Cap is reached on the exact completed question, regardless of accuracy',()=>{let s=L.configure({}, {enabled:true,questions:3},now);for(let n=1;n<=3;n++)s=L.count(s,round('r'+n,'play-initial',n%2===0,2),now);eq(s.completed,3);ok(L.status(s).reached);eq(s.reachedAt,now);assert.throws(()=>L.count(s,round('r4'),now));eq(L.count(s,round('r3'),now),s);});
test('Serialization and normalization preserve a reached allowance',()=>{const s=L.count(L.configure({}, {enabled:true,questions:1},now),round('r'),now);ok(L.status(JSON.parse(JSON.stringify(s))).reached);});
test('A one-time extension adds genuinely available questions',()=>{let s={enabled:true,questions:5,completed:10};s=L.extend(s,5,now);eq(L.status(s).remaining,5);eq(s.questions,5);eq(s.bonus,10);});
test('Removing the cap keeps the counter and allows another question',()=>{let s=L.count(L.configure({}, {enabled:true,questions:1},now),round('a'),now);s=L.disable(s,now);eq(L.status(s).reached,false);s=L.count(s,round('b'),now);eq(s.completed,2);});
test('Changing the limit cannot silently clear completed questions',()=>{let s=L.configure({completed:8,bonus:5}, {enabled:true,questions:5},now);eq(s.completed,8);eq(s.bonus,0);ok(L.status(s).reached);});
test('A parent restart preserves the configured allowance but clears one-time extras',()=>{const s=L.restart({enabled:true,questions:10,bonus:5,completed:15,countedRoundIds:['r']},'new',now);eq(s.questions,10);eq(s.bonus,0);eq(s.completed,0);eq(s.countedRoundIds,[]);eq(s.sessionId,'new');});
test('A stale question from a previous adventure cannot consume the new allowance',()=>{assert.throws(()=>L.count(L.restart({},'new',now),round('r','old'),now));});
test('Only whole-number limits from 1 to 200 are accepted',()=>{for(const x of [0,-1,1.2,201,Infinity,NaN,'10']){assert.throws(()=>L.configure({}, {enabled:true,questions:x},now));assertions++;}});
let seed=308,actions=0;function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
test('20,000 seeded state transitions retain counting, limit, and reset invariants',()=>{
 let s=L.configure({}, {enabled:true,questions:10},now),expected=0,id=0;
 for(let i=0;i<20000;i++){
  const op=Math.floor(rng()*6);actions++;
  if(op===0&&!L.status(s).reached){const r=round('r'+(++id),s.sessionId,rng()>.5,rng()>.5?1:2);s=L.count(s,r,now);expected++;const again=L.count(s,r,now);eq(again,s);}
  else if(op===1){s=L.configure(s,{enabled:rng()>.2,questions:1+Math.floor(rng()*50)},now);}
  else if(op===2&&s.enabled){s=L.extend(s,1+Math.floor(rng()*20),now);}
  else if(op===3){s=L.disable(s,now);}
  else if(op===4){s=L.restart(s,'session'+i,now);expected=0;}
  else {s=L.normalize(JSON.parse(JSON.stringify(s)));}
  const t=L.status(s);eq(t.completed,expected);eq(t.reached,t.enabled&&t.completed>=t.limit);ok(!t.enabled||t.remaining>=0);ok(t.countedRoundIds.length===new Set(t.countedRoundIds).size);
 }
});
const out=path.join(__dirname,'../test-results');fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'v308-play-limits.json'),JSON.stringify({result:'PASS',checks,unitTests:checks.length,seed:308,seededTransitions:actions,assertions},null,2));console.log('Passed',checks.length,'tests;',actions,'seeded transitions;',assertions,'assertions.');
