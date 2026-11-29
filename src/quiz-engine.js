/* Little Explorer v3.07 - pure, offline, seeded quiz generation.
 * Facts live only in animal.traits. A missing relationship is UNKNOWN, not false.
 * No DOM, storage, wall-clock time, network, or mutable global randomness here.
 */
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AQQuiz = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';
  const MATCH='match', NONMATCH='nonmatch', UNKNOWN='unknown';
  const BANDS=['tiny','small','medium','big','huge'];
  const COUNTS={3:{1:35,2:65},4:{1:10,2:60,3:30},6:{1:10,2:30,3:40,4:20,5:0}};
  const clone=x=>JSON.parse(JSON.stringify(x));
  function hash(s){let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
  function random(seed){let s=hash(seed);return ()=>{s+=0x6D2B79F5;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};}
  function shuffle(xs,rng){const r=xs.slice();for(let i=r.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[r[i],r[j]]=[r[j],r[i]];}return r;}
  function weighted(items,weight,rng){const ws=items.map(x=>Math.max(0,Number(weight(x))||0));let s=ws.reduce((a,b)=>a+b,0);if(!s)return items[Math.floor(rng()*items.length)];s=rng()*s;for(let i=0;i<items.length;i++){s-=ws[i];if(s<0)return items[i];}return items[items.length-1];}
  function assessable(a){return !!a&&a.published!==false&&a.isBaseline!==false&&a.traits?.schemaVersion===1;}
  function evaluate(a,c){
    if(!assessable(a)||!c?.predicate||c.retired)return UNKNOWN;
    const t=a.traits,p=c.predicate;
    if(p.domain==='size'){
      const s=t.size?.assessment;
      if(!s||s.state!=='journal-band'||!BANDS.includes(s.band))return UNKNOWN;
      return s.band===p.value?MATCH:NONMATCH;
    }
    if(p.domain==='group'||p.domain==='relatives'){
      const q=t.classification;
      if(!q||!['catalog-checked','reviewed'].includes(q.status))return UNKNOWN;
      const v=p.domain==='group'?q.groupId:q.relatedGroupId;
      return typeof v==='string'&&v.length?(v===p.value?MATCH:NONMATCH):UNKNOWN;
    }
    const q=t[p.domain];
    if(!q||!Array.isArray(q.includes)||!Array.isArray(q.excludes))return UNKNOWN;
    const yes=q.includes.includes(p.value),no=q.excludes.includes(p.value);
    if(yes&&no)return UNKNOWN; // conflicting records fail closed
    return yes?MATCH:no?NONMATCH:UNKNOWN;
  }
  function pools(catalog, discovered, concept){
    const ids=discovered instanceof Set?discovered:new Set(discovered||[]),cue=new Set(concept.cueAnimalIds||[]);
    const out={positive:[],negative:[],unknown:[],examples:[]};
    for(const a of catalog){
      const v=evaluate(a,concept);
      if(v===MATCH&&!cue.has(a.id))out.examples.push(a.id);
      if(!ids.has(a.id)||cue.has(a.id))continue;
      out[v===MATCH?'positive':v===NONMATCH?'negative':'unknown'].push(a.id);
    }
    return out;
  }
  function availablePlans(catalog,discovered,concepts,topic=''){
    return concepts.filter(c=>(!topic||c.topic===topic)&&!c.retired).map(c=>{
      const p=pools(catalog,discovered,c);
      const required=c.examplePolicy==='required-related';
      const undiscovered=p.examples.some(id=>!p.positive.includes(id));
      const canReserve=!required||undiscovered||(p.positive.length>=2&&p.positive.length+p.negative.length>=4);
      return {concept:c,pool:p,eligible:!!p.positive.length&&!!p.negative.length&&p.positive.length+p.negative.length>=3&&canReserve};
    }).filter(p=>p.eligible);
  }
  function signature(ids){return [...ids].sort().join('|');}
  function feasibleCounts(n,p,q){const counts=[];for(let k=Math.max(1,n-q);k<=Math.min(n-1,p);k++)counts.push(k);return counts;}
  function recentFields(h){return {options:h.optionIds||h.options||[],answers:h.correctIds||h.answers||[],conceptId:h.conceptId,topic:h.topic};}
  function boardPenalty(options,answers,concept,recent){
    const sig=signature(options),aSig=signature(answers);let penalty=0;
    recent.slice(-12).reverse().forEach((h,i)=>{
      const x=recentFields(h),same=signature(x.options)===sig;
      if(same)penalty+=i===0?100000:Math.max(50,1500-i*100);
      if(i<4&&x.answers.length&&signature(x.answers)===aSig&&x.conceptId===concept.id)penalty+=120/(i+1);
      if(i<3&&x.options.length){const overlap=options.filter(id=>x.options.includes(id)).length/options.length;penalty+=overlap*10/(i+1);}
    });return penalty;
  }
  function sample(xs,n,rng,recent){
    const seen=new Map();for(const h of recent.slice(-8))for(const id of recentFields(h).options)seen.set(id,(seen.get(id)||0)+1);
    const list=xs.slice(),picked=[];while(picked.length<n&&list.length){const id=weighted(list,x=>1/(1+(seen.get(x)||0)*0.3),rng);picked.push(id);list.splice(list.indexOf(id),1);}return picked;
  }
  function makeBoard(plan,catalog,maxChoices,recent,rng){
    const c=plan.concept,p=plan.pool,required=c.examplePolicy==='required-related';
    const examples=[];const unseen=shuffle(p.examples.filter(id=>!p.positive.includes(id)),rng);
    if(required){
      examples.push(...unseen.slice(0,2));
      if(!examples.length)examples.push(weighted(p.positive,()=>1,rng));
      // A second discovered reference is optional; never consume the only answer.
      if(examples.length<2&&p.positive.filter(id=>!examples.includes(id)).length>=3&&p.positive.length+p.negative.length-examples.length>=5)
        examples.push(shuffle(p.positive.filter(id=>!examples.includes(id)),rng)[0]);
    }
    const pos=p.positive.filter(id=>!examples.includes(id)),neg=p.negative.filter(id=>!examples.includes(id));
    const total=pos.length+neg.length;
    const possible=[6,4,3].filter(n=>n<=maxChoices&&n<=total&&feasibleCounts(n,pos.length,neg.length).length);
    if(!possible.length)return null;
    let best=null;
    for(const n of possible){
      const counts=feasibleCounts(n,pos.length,neg.length);
      const singleStreak=recent.length>=2&&recent.slice(-2).every(h=>(h.correctIds||h.answers||[]).length===1);
      const k=weighted(counts,x=>{
        if(x===1&&singleStreak&&counts.some(v=>v>1))return 0;
        const w=COUNTS[n]?.[x];return w>0?w:counts.some(v=>(COUNTS[n]?.[v]||0)>0)?0:1;
      },rng);
      let candidate=null;
      for(let attempt=0;attempt<24;attempt++){
        const answers=sample(pos,k,rng,recent),options=shuffle([...answers,...sample(neg,n-k,rng,recent)],rng);
        const cost=boardPenalty(options,answers,c,recent);
        if(!candidate||cost<candidate.cost)candidate={options,answers,cost,n,k};
      }
      // Deterministic one-swap fallback: an available alternative must not be
      // missed just because 24 seeded samples happened to repeat the last board.
      const last=recent.length?signature(recentFields(recent[recent.length-1]).options):'';
      if(signature(candidate.options)===last){
        outer:for(const pool of [pos,neg])for(const add of pool.filter(id=>!candidate.options.includes(id)))for(const rem of candidate.options.filter(id=>pool.includes(id))){
          const options=candidate.options.map(id=>id===rem?add:id),answers=candidate.answers.map(id=>id===rem?add:id);
          candidate={...candidate,options,answers,cost:boardPenalty(options,answers,c,recent)};break outer;
        }
      }
      if(!best||candidate.cost<best.cost)best=candidate;
      if(candidate.cost<100000)break; // preserve larger boards unless the last set is unavoidable
    }
    if(!best)return null;
    const eligibleExamples=shuffle(p.examples.filter(id=>!best.options.includes(id)&&!examples.includes(id)),rng);
    if(!required)examples.push(...eligibleExamples.slice(0,2));
    else if(examples.length<2)examples.push(...eligibleExamples.slice(0,2-examples.length));
    // Baked-in cue animals were removed from both answer pools above.
    return {...best,exampleIds:examples};
  }
  function generate({catalog,discovered,concepts,topic='',conceptId='',maxChoices=6,seed=1,recent=[],guide='boy'}){
    const rng=random(seed),plans=availablePlans(catalog,discovered,concepts,topic).filter(p=>!conceptId||p.concept.id===conceptId);
    if(!plans.length)return null;
    const history=recent.slice(-24),last=history[history.length-1];
    const ranked=shuffle(plans,rng).map(plan=>{
      const c=plan.concept;
      const repetitions=history.slice(-6).filter(h=>h.conceptId===c.id).length;
      const topicRepeats=history.slice(-3).filter(h=>h.topic===c.topic).length;
      const availableReferences=plan.pool.examples.some(id=>!plan.pool.positive.includes(id));
      const maxPositive=plan.pool.positive.length-(c.examplePolicy==='required-related'&&!availableReferences?1:0);
      const recentSingle=history.slice(-3).some(h=>recentFields(h).answers.length===1);
      const singlePenalty=maxPositive===1&&recentSingle?30:0;
      return {plan,score:repetitions*15+(last?.conceptId===c.id?60:0)+(!topic?topicRepeats*8:0)+singlePenalty+rng()*12};
    }).sort((a,b)=>a.score-b.score);
    let chosen=null;
    for(const item of ranked){
      const b=makeBoard(item.plan,catalog,[3,4,6].includes(maxChoices)?maxChoices:6,history,rng);
      if(!b)continue;
      const cost=b.cost+item.score;
      if(!chosen||cost<chosen.cost)chosen={b,concept:item.plan.concept,cost};
      // Further candidates are useful only to avoid a recent board, not to skew
      // the intended answer-count distribution toward easy single-answer topics.
      if(b.cost<1000)break;
    }
    if(!chosen)return null;
    const {b,concept:c}=chosen,sig=signature(b.options);
    const repeatPractice=history.slice(-8).some(h=>signature(recentFields(h).options)===sig);
    const result={id:'round-'+hash(seed+':'+c.id+':'+sig).toString(36),seed:String(seed),generatorVersion:'3.07.1',conceptId:c.id,topic:c.topic,topicFilter:topic,
      guide:guide==='girl'?'girl':'boy',options:b.options,answers:b.answers,exampleIds:b.exampleIds,
      expectedCount:b.answers.length,boardSignature:sig,contentRevision:c.contentRevision||'v3.07-attributes-1',
      concept:clone(c),repeatPractice,scarce:b.n<maxChoices,sourceReview:'Scoped catalog data; independent content signoff remains a release gate.'};
    assertRound(result,catalog);return result;
  }
  function assertRound(r,catalog){
    const map=new Map(catalog.map(a=>[a.id,a]));
    if(![3,4,6].includes(r.options.length)||new Set(r.options).size!==r.options.length)throw Error('Invalid board size or duplicate animals');
    if(!r.answers.length||r.answers.length>=r.options.length)throw Error('All or no answers');
    if(r.expectedCount!==r.answers.length)throw Error('Answer count mismatch');
    for(const id of r.options){const state=evaluate(map.get(id),r.concept);if(state!==(r.answers.includes(id)?MATCH:NONMATCH))throw Error('Unreviewed or misgraded choice '+id);}
    for(const id of [...r.exampleIds,...(r.concept.cueAnimalIds||[])])if(r.options.includes(id))throw Error('Teaching example overlaps answer board');
    if(r.concept.examplePolicy==='required-related'&&!r.exampleIds.length)throw Error('Missing related-family example');
    return true;
  }
  function historyEntry(r){return {id:r.id,seed:r.seed,conceptId:r.conceptId,topic:r.topic,optionIds:r.options.slice(),correctIds:r.answers.slice(),exampleIds:r.exampleIds.slice(),contentRevision:r.contentRevision,boardSignature:r.boardSignature,repeatPractice:r.repeatPractice};}
  return Object.freeze({MATCH,NONMATCH,UNKNOWN,BANDS,COUNTS,evaluate,pools,availablePlans,feasibleCounts,generate,assertRound,historyEntry,signature,random,hash});
});
