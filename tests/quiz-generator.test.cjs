'use strict';
const fs=require('fs'),assert=require('assert'),path=require('path');
const root=path.resolve(__dirname,'..'),Q=require('../src/quiz-engine.js');
const animals=JSON.parse(fs.readFileSync(path.join(root,'data/animals.json'))),content=JSON.parse(fs.readFileSync(path.join(root,'data/learning-content.json')));
const concepts=content.concepts,all=animals.map(a=>a.id),checks=[],scenarios=[];
function test(name,f){f();checks.push(name);console.log('PASS',name);}
let emitted=0,notAvailable=0;
function run(name,iterations,getFixture){const rounds=[],counts={},hist=[],boards=new Set();let repeats=0,ones=0,miss=0;const start=performance.now();
 for(let i=0;i<iterations;i++){
  const f=getFixture(i),recent=f.history===false?[]:hist;
  const args={catalog:animals,concepts,discovered:all,recent,seed:name+':'+i,...f};delete args.history;
  const r=Q.generate(args);if(!r){notAvailable++;miss++;continue;}emitted++;Q.assertRound(r,args.catalog);
  assert(r.options.every(id=>args.discovered.includes(id)),'Not discovered option');
  assert(r.exampleIds.every(id=>!r.options.includes(id)));
  if(r.repeatPractice)repeats++;
  counts[r.options.length+'/'+r.answers.length]=(counts[r.options.length+'/'+r.answers.length]||0)+1;if(r.answers.length===1)ones++;
  boards.add(r.boardSignature);
  hist.push(Q.historyEntry(r));if(hist.length>24)hist.shift();if(i<5)rounds.push(r);
 }
 scenarios.push({name,iterations,emitted:iterations-miss,unavailable:miss,counts,uniqueBoards:boards.size,repeatedPractice:repeats,singleAnswerRounds:ones,durationMs:Math.round(performance.now()-start),sample:rounds});
}
test('All active templates use predicates, with no manual answer lists',()=>{assert.equal(animals.length,50);assert.equal(concepts.length,27);for(const c of concepts){assert(c.predicate);assert(!('matches'in c));assert(!('contrasts'in c));}});
test('Missing and conflicting food facts are UNKNOWN',()=>{const a=structuredClone(animals[0]),c=concepts.find(c=>c.id==='fish-food');a.traits.food={includes:[],excludes:[]};assert.equal(Q.evaluate(a,c),Q.UNKNOWN);a.traits.food={includes:['fish'],excludes:['fish']};assert.equal(Q.evaluate(a,c),Q.UNKNOWN);});
test('Handmade and unpublished animals excluded from assessment',()=>{for(const a of [{...animals[0],isBaseline:false},{...animals[0],published:false}])for(const c of concepts)assert.equal(Q.evaluate(a,c),Q.UNKNOWN);});
test('Snail and earthworm have distinct groups',()=>{assert.equal(animals.find(a=>a.id==='snail').traits.classification.groupId,'mollusk');assert.equal(animals.find(a=>a.id==='worm').traits.classification.groupId,'annelid');});
test('Descriptions do not depend on assessment eligibility',()=>{for(const a of animals){assert(a.traits.size.display.bands.length);assert(a.traits.size.display.note);}assert.equal(animals.find(a=>a.id==='dog').traits.size.display.mode,'range');});
test('Same seed + content + discoveries + history reproduces complete round',()=>{const args={catalog:animals,concepts,discovered:all,seed:1234,recent:[]};assert.deepStrictEqual(Q.generate(args),Q.generate(args));});
test('Adding a trait-reviewed fixture works without changing templates',()=>{const a=structuredClone(animals.find(a=>a.id==='giraffe'));a.id='fixture-new-huge';const c=concepts.find(c=>c.id==='size-huge');assert(Q.pools([...animals,a],[...all,a.id],c).positive.includes(a.id));assert(!Q.pools([...animals,a],[...all],c).positive.includes(a.id));});
test('Variable size examples never become either correct or incorrect choices',()=>{for(const c of concepts.filter(c=>c.topic==='size')){const p=Q.pools(animals,all,c);for(const a of animals.filter(a=>a.traits.size.assessment.state==='ambiguous'))assert(!p.positive.includes(a.id)&&!p.negative.includes(a.id));}});
test('Empty, one, two and one-group-only fixtures terminate safely',()=>{for(const discovered of [[],['dog'],['dog','coyote'],['ant','bee','cricket']]){for(const c of concepts){const r=Q.generate({catalog:animals,concepts,discovered,conceptId:c.id,seed:'sparse'});if(r)Q.assertRound(r,animals);}}});
run('full-mixed',3000,()=>({maxChoices:6}));
for(const id of ['size-tiny','size-small','size-medium','size-big','size-huge'])run(id,800,()=>({conceptId:id,topic:'size',maxChoices:6}));
run('four-animal-size',1000,()=>({discovered:['ant','cricket','hummingbird','parakeet'],topic:'size',maxChoices:4}));
run('partial-collections',2000,i=>{const rng=Q.random('subset'+i);const ids=all.filter(()=>rng()<0.2+(i%5)*0.15);return {discovered:ids,maxChoices:i%2?4:6};});
run('family-only',1000,()=>({topic:'family',maxChoices:6}));
run('food-only',1000,()=>({topic:'food',maxChoices:6}));
run('habitat-only',1000,()=>({topic:'habitat',maxChoices:6}));
test('At least 10,000 real-catalog seeded rounds generated and validated',()=>assert(emitted>=10000));
test('Huge rounds no longer reserve one of the only two matching animals',()=>{const s=scenarios.find(s=>s.name==='size-huge');assert(s.counts['6/2']>s.counts['6/1']);assert(s.counts['6/2']>0);});
test('Ample full collections avoid immediately repeated unordered boards',()=>{const recent=[];let previous=null;for(let i=0;i<600;i++){const r=Q.generate({catalog:animals,concepts,discovered:all,seed:'dedup'+i,recent});assert.notEqual(r.boardSignature,previous);previous=r.boardSignature;recent.push(Q.historyEntry(r));if(recent.length>24)recent.shift();}});
// Check weights separately from scarcity and anti-repetition adaptation.
const fixture=Array.from({length:48},(_,i)=>{const a=structuredClone(animals[0]);a.id='balanced-'+i;a.traits.classification.groupId=i<24?'mammal':'bird';return a;});
const testConcept={id:'balanced',topic:'family',title:'Balanced test',predicate:{domain:'group',value:'mammal'},examplePolicy:'optional-on-help',contentRevision:'fixture'};
for(const n of [4,6])test('Unconstrained '+n+'-card answer counts follow stated weights',()=>{const bins={};for(let i=0;i<10000;i++){const r=Q.generate({catalog:fixture,concepts:[testConcept],discovered:fixture.map(a=>a.id),seed:'weights'+n+':'+i,maxChoices:n,recent:[]});bins[r.answers.length]=(bins[r.answers.length]||0)+1;Q.assertRound(r,fixture);}for(const [k,w] of Object.entries(Q.COUNTS[n]))if(w>0)assert(Math.abs((bins[k]||0)/10000-w/100)<0.025,JSON.stringify(bins));scenarios.push({name:'balanced-weight-fixture-'+n,iterations:10000,counts:bins});});
fs.mkdirSync(path.join(root,'test-results'),{recursive:true});
const report={result:'PASS',generator:'3.07.1',seedPolicy:'Each draw uses deterministic scenario:index. Same input recreates result.',realCatalogRounds:emitted,balancedFixtureRounds:20000,unavailable:notAvailable,checks,scenarios,limitations:['Synthetic generation verifies code invariants, not scientific truth or child comprehension.','Inherited food/habitat contrast scope retained with provenance; missing facts are UNKNOWN.','Size grading uses retained journal conventions, not measured cross-species thresholds.']};
fs.writeFileSync(path.join(root,'test-results/v307-synthetic.json'),JSON.stringify(report,null,2));console.log('PASS totals:',emitted,'catalog rounds + 20000 balancing fixture rounds');
