/* v3.01: local learning engine. Modes affect presentation, never answers or attempts. */
const V3_TOPICS = [
  {id:'size', title:'Size & comparison', short:'Size', icon:'topic-size', color:'peach', caption:'Big, small, tall and heavy.'},
  {id:'food', title:'Food & diets', short:'Food', icon:'topic-food', color:'leaf', caption:'Discover what is on the menu.'},
  {id:'habitat', title:'Homes & habitats', short:'Homes', icon:'topic-habitat', color:'blue', caption:'Connect animals with places.'},
  {id:'family', title:'Groups & relatives', short:'Families', icon:'topic-family', color:'lilac', caption:'Different animals. Shared connections.'}
];
let learningRound = null;
let learningSession = { completed: 0, concepts: [] };
let learningBusy = false;
const E = value => escapeHtml(value);
function v3Asset(id, cls = '', alt = '') {
  const a = window.LEA_V3_ASSETS?.[id];
  return a ? `<img class="v3-art ${cls}" src="${E(a.src)}" alt="${E(alt)}" draggable="false">` : '';
}
function v3Icon(name, cls='') {
  const paths = {
    check:'<path d="m5 12 4 4L19 6"/>', close:'<path d="m6 6 12 12M18 6 6 18"/>',
    arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>', back:'<path d="M19 12H5m6-6-6 6 6 6"/>',
    heart:'<path d="M20.8 4.6c-2.2-2.2-5.7-2.2-7.9 0L12 5.5l-.9-.9c-2.2-2.2-5.7-2.2-7.9 0s-2.2 5.7 0 7.9L12 21l8.8-8.5c2.2-2.2 2.2-5.7 0-7.9Z"/>',
    trash:'<path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',
    retry:'<path d="M20 7a8 8 0 1 0 0 10M20 3v5h-5"/>',
    eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    star:'<path d="m12 2 3 6.2 7 .9-5 4.9 1.2 7-6.2-3.3L5.8 21 7 14 2 9.1l7-.9Z"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15" r="1"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
    camera:'<path d="M8 5 10 2h4l2 3h5v16H3V5Z"/><circle cx="12" cy="13" r="4"/>',
    hand:'<path d="M8 12V5a2 2 0 0 1 4 0v6l2-1 2 1 2-1 3 3-2 8H9l-6-7a2 2 0 0 1 3-2l2 2"/>',
    copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',
    share:'<circle cx="5" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8 10 7-4M8 14l7 4"/>'
  };
  return `<svg class="v3-svg ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.star}</svg>`;
}
function pictureMode() { return appState.preferences?.mode !== 'reading'; }
function modeSwitch(compact = false) {
  const picture = pictureMode();
  return `<div class="v3-mode-switch ${compact ? 'compact-mode' : ''}" role="group" aria-label="Learning presentation mode">
    <button type="button" data-v3="mode" data-value="picture" class="${picture?'active':''}" aria-pressed="${picture}" aria-label="Picture mode">${v3Asset('mode-picture')}<span>Pictures</span></button>
    <button type="button" data-v3="mode" data-value="reading" class="${!picture?'active':''}" aria-pressed="${!picture}" aria-label="Reading mode"><b class="aa">Aa</b><span>Reading</span></button>
  </div>`;
}
function conceptById(id) { return window.LEARNING_CONTENT.concepts.find(c=>c.id===id); }
function conceptPool(c) {
  const found = new Set(allAnimals().filter(a=>isUnlocked(a.id) && a.isBaseline !== false).map(a=>a.id));
  return { positive: c.matches.filter(id=>found.has(id)), negative: c.contrasts.filter(id=>found.has(id)), referenceReady: !c.referenceAnimal || found.has(c.referenceAnimal) };
}
function conceptEligible(c) { const p=conceptPool(c); return p.referenceReady && p.positive.length>0 && p.negative.length>0 && p.positive.length+p.negative.length>=3; }
function eligibleConcepts(topic) { return window.LEARNING_CONTENT.concepts.filter(c=>(!topic||c.topic===topic) && conceptEligible(c)); }
function topicInfo(id) { return V3_TOPICS.find(t=>t.id===id)||V3_TOPICS[0]; }
function miniAnimal(id, cls='') { const a=getAnimal(id); return a?`<span class="v3-mini-animal ${cls}">${imgMarkup(a)}<small>${E(a.name)}</small></span>`:''; }
function topicVisual(t) { return `<div class="v3-topic-art">${v3Asset(t.icon)}${t.id==='family'?'<span class="v3-tree-leaves">'+['cat','lion','tiger'].filter(isUnlocked).slice(0,3).map(id=>miniAnimal(id)).join('')+'</span>':''}</div>`; }
function renderLearningHub() {
  if (routeParams.tab==='badges') {
    shell(`<section class="v3-page-head"><div><p class="eyebrow">Explorer club</p><h1>Little adventures. Big discoveries.</h1></div><button class="btn" data-route="explorerClub">${v3Icon('back')} Learn & Play</button></section><div class="badge-album badge-album-v203">${earnedBadges().map(badgeCard).join('')}</div>`);
    return;
  }
  const topic = routeParams.topic ? topicInfo(routeParams.topic) : null;
  const found = allAnimals().filter(a=>isUnlocked(a.id)).length;
  const available = eligibleConcepts(topic?.id);
  const concepts = topic ? window.LEARNING_CONTENT.concepts.filter(c=>c.topic===topic.id) : [];
  shell(`<section class="v3-hub">
    <header class="v3-page-head"><div><p class="eyebrow">Explorer club / Learn & Play</p><h1>${topic?E(topic.title):'A little wonder, every day.'}</h1><p class="v3-lead">${topic?'Look for connections in the animals you discovered.':'Your discoveries are the beginning. Let\'s find out what connects them.'}</p></div>${modeSwitch()}</header>
    <div class="v3-hub-toolbar">
      ${topic?`<button class="v3-text-button" data-route="explorerClub">${v3Icon('back')} All adventures</button>`:`<span class="v3-soft-label">${found} discovered animal${found===1?'':'s'} to learn with</span>`}
      <button class="v3-text-button" data-route="explorerClub" data-tab="badges">${v3Icon('star')} My badges</button>
    </div>
    ${!topic?`<div class="v3-topic-grid">${V3_TOPICS.map(t=>{
      const n=eligibleConcepts(t.id).length;
      return `<button class="v3-topic-tile tone-${t.color}" data-v3="topic" data-topic="${t.id}" aria-label="${E(t.title)}">${topicVisual(t)}<span class="v3-topic-copy"><strong>${E(t.title)}</strong><small>${E(t.caption)}</small></span><span class="v3-topic-arrow">${v3Icon('arrow')}</span></button>`;
    }).join('')}</div>`:`<div class="v3-concept-grid">${concepts.map(c=>{
      const ready=conceptEligible(c), p=conceptPool(c), demonstrated=appState.learning.concepts[c.id]?.exposures>0;
      return `<button class="v3-concept-card ${ready?'':'needs-discoveries'}" data-v3="concept" data-id="${c.id}" aria-label="${E(c.title)}${ready?'':' - discover more examples'}">${v3Asset(c.icon)}<strong>${E(c.title)}</strong><small>${ready?(demonstrated?'Explore again':'Look, then play'):'Discover more examples'}</small><span class="v3-concept-flag">${v3Icon(ready?'arrow':'lock')}</span></button>`;
    }).join('')}</div>`}
    <section class="v3-practice-banner"><div class="v3-practice-art">${v3Asset('activity-multi-select')}</div><div><h2>Choose all the animals that belong.</h2><p>Four or six choices when your discoveries allow. Take a look first, or jump into a challenge.</p><div class="v3-practice-buttons"><button class="btn green" data-v3="start" data-topic="${topic?.id||''}" data-guided="true" ${available.length?'':'disabled'}>${v3Icon('eye')} Show me, then play</button><button class="btn ghost" data-v3="start" data-topic="${topic?.id||''}" data-guided="false" ${available.length?'':'disabled'}>${v3Icon('check')} Challenge</button></div></div></section>
    ${learningRound && !learningRound.final?`<button class="v3-resume" data-route="learning">${v3Icon('retry')} Continue your activity</button>`:''}
    ${!available.length?`<section class="v3-empty-learning">${v3Asset('action-look-closely')}<div><h2>Your next adventure begins outside.</h2><p>Find at least three animals with a useful comparison. Size activities also need the reference cat or rabbit. We never turn unknown facts into wrong answers.</p><button class="btn green" data-route="discover">${v3Icon('camera')} Discover an animal</button></div></section>`:''}
    <p class="v3-footnote">Picture and Reading modes change the explanation, not the answers or difficulty. No timers. No streaks.</p>
  </section>`);
}
function randomize(list) { const a=[...list]; for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }
async function startLearning(topic='', id='', guided=true) {
  const pool=eligibleConcepts(topic);
  let c=id ? conceptById(id) : [...pool].sort((a,b)=>{
    const aa=appState.learning.concepts[a.id]?.lastSeen||'';
    const bb=appState.learning.concepts[b.id]?.lastSeen||'';
    return Number(learningSession.concepts.includes(a.id))-Number(learningSession.concepts.includes(b.id)) || aa.localeCompare(bb);
  })[0];
  if (!c || !conceptEligible(c)) {
    if(c) return showConceptRequirements(c);
    return toast('Discover a few more animals to make this comparison.');
  }
  const p=conceptPool(c), total=p.positive.length+p.negative.length;
  const count=total>=6?6:total>=4?4:3;
  let positives=Math.min(p.positive.length, count>=6?3:2);
  positives=Math.max(positives,count-p.negative.length);
  positives=Math.min(positives,count-1);
  const answers=randomize(p.positive).slice(0,positives);
  const options=randomize([...answers,...randomize(p.negative).slice(0,count-answers.length)]);
  learningRound={id:uid('round'),conceptId:c.id,topic:c.topic,options,answers,selected:[],secured:[],wrong:[],attempts:0,revision:0,lastCheckedRevision:-1,phase:guided?'look':'play',final:false,success:false,needsRetry:false,usedHint:false,hadDemonstration:guided,recorded:false,startedAt:new Date().toISOString()};
  if(guided) await markExposure(c.id);
  setRoute('learning');
}
function showConceptRequirements(c) {
  const p=conceptPool(c);
  const missing=c.referenceAnimal&&!p.referenceReady?[c.referenceAnimal]:[...c.matches.filter(id=>!isUnlocked(id)),...c.contrasts.filter(id=>!isUnlocked(id))].slice(0,4);
  openV3Dialog(`<div class="v3-dialog-title">${v3Asset(c.icon)}<h2>A few discoveries first</h2></div><p>We need discovered examples and a different animal to compare with. These discoveries could help:</p><div class="v3-dialog-animals">${missing.map(id=>`<span class="v3-locked-mini">${miniAnimal(id)}</span>`).join('')}</div><p>Your collection stays locked until you discover an animal. No pretend discoveries are added.</p><button class="btn green" data-v3="close-dialog">${v3Icon('check')} Got it</button>`,'Discover more examples');
}
async function markExposure(id) {
  const old=appState.learning.concepts[id]||{};
  appState.learning.concepts[id]={...old,exposures:(old.exposures||0)+1,lastSeen:new Date().toISOString()};
  await saveState();
}
function roundPrompt(c) {
  if(c.topic==='family') {
    const example=c.matches.find(isUnlocked);
    return `<div class="v3-question-visual family-prompt">${v3Asset(c.id.startsWith('relatives-')?'topic-family':c.icon)}${example?miniAnimal(example):''}</div>`;
  }
  return `<div class="v3-question-visual ${c.topic==='size'?'size-prompt':''}">${v3Asset(c.icon)}${c.referenceAnimal?`<span class="v3-compare-symbol" aria-hidden="true">${c.id==='smaller-cat'?'&lt;':'&gt;'}</span>${miniAnimal(c.referenceAnimal)}`:'<span class="v3-connect-dot" aria-hidden="true">&#8594;</span>'+v3Asset('activity-multi-select')}</div>`;
}
function lessonExamples(c, final=false) {
  const r=learningRound;
  const refs=final ? r.answers : r.answers.slice(0,3);
  if(c.topic==='size') {
    const ref=c.referenceAnimal;
    const less=c.id==='smaller-cat';
    return `<div class="v3-size-stage"><span class="v3-size-reference">${miniAnimal(ref)}<small>Reference</small></span><span class="v3-size-sign">${v3Asset(c.icon)}</span><span class="v3-size-example ${less?'smaller':'larger'}">${miniAnimal(refs[0])}</span></div><p class="v3-footnote">Schematic comparison of grown-up animals, not a measured scale.</p>`;
  }
  return `<div class="v3-example-group ${c.topic==='family'?'related-examples':''}"><div class="v3-example-anchor">${v3Asset(c.icon)}${c.topic==='family'?'<span class="v3-family-branches" aria-hidden="true"></span>':''}</div><div class="v3-example-animals">${refs.map(id=>`<button type="button" class="v3-example" data-v3="demo" aria-label="Look at ${E(getAnimal(id).name)}">${imgMarkup(getAnimal(id))}<strong>${E(getAnimal(id).name)}</strong><span class="v3-example-link">${v3Asset(c.icon)}${v3Icon('check')}</span></button>`).join('')}</div></div>`;
}
function renderLearning() {
  if(!learningRound) return setRoute('explorerClub');
  const r=learningRound,c=conceptById(r.conceptId);
  if(!c || r.options.some(id=>!isUnlocked(id))) {learningRound=null; return setRoute('explorerClub');}
  const finalExplain=r.phase==='explain';
  if(r.phase==='look' || finalExplain){
    shell(`<section class="v3-lesson ${pictureMode()?'is-picture':'is-reading'}">
      <div class="v3-learning-top"><button class="v3-circle" data-v3="exit-round" aria-label="Back to learning topics">${v3Icon('back')}</button><span class="v3-soft-label">${finalExplain?'Look at the connection':'Look, then play'}</span>${modeSwitch(true)}</div>
      <header class="v3-lesson-title"><p class="eyebrow">${E(topicInfo(c.topic).title)}</p><h1>${E(c.title)}</h1></header>
      ${lessonExamples(c,finalExplain)}
      <div class="v3-teaching-caption ${pictureMode()?'picture-caption':''}"><p>${E(c.explain)}</p></div>
      <div class="v3-lesson-action"><span class="v3-tap-cue">${v3Asset('action-tap-card')}<small>Tap to look closely</small></span><button class="v3-big-action green" data-v3="${finalExplain?'back-board':'play-round'}" aria-label="${finalExplain?'Back to answers':'Play this activity'}">${v3Icon(finalExplain?'back':'arrow')}<span>${finalExplain?'Answers':'Let\'s play'}</span></button></div>
    </section>`); return;
  }
  const checked=new Set(r.answers.filter(id=>r.selected.includes(id))), remaining=r.answers.length-checked.size;
  const gradedCount=(r.final||r.needsRetry)?checked.size:r.secured.length;
  let status='Choose all that match';
  if(r.final) status=r.success?'You found the connection!':'Let\'s look at the answers.';
  else if(r.needsRetry) status=r.wrong.length?'Some belong. Let\'s try again.':remaining===1?'Great find! One more belongs.':'Great finds! There are more.';
  const feedback=r.final?(r.success?'success':'reveal'):r.needsRetry?'almost':'';
  shell(`<section class="v3-playboard ${pictureMode()?'is-picture':'is-reading'} ${feedback}" aria-label="Learning activity">
    <div class="v3-learning-top"><button class="v3-circle" data-v3="exit-round" aria-label="Back to learning topics">${v3Icon('back')}</button><div class="v3-session-dots" aria-label="${learningSession.completed} activities completed this session">${[0,1,2].map(i=>`<i class="${i<learningSession.completed?'done':''}"></i>`).join('')}</div>${modeSwitch(true)}</div>
    <div class="v3-question">${roundPrompt(c)}<div><h1>${E(pictureMode()?c.title:c.question)}</h1><p>${pictureMode()?'Tap all that match.':E(c.topic==='habitat'?'These are our examples, not the only habitats.':'More than one animal may belong.')}</p></div><button class="v3-circle hint-button" data-v3="round-hint" aria-label="Show a visual hint">${v3Icon('eye')}</button></div>
    <div class="v3-options count-${r.options.length}" role="group" aria-label="Animal choices">${r.options.map(id=>{
      const selected=r.selected.includes(id), correct=r.answers.includes(id), secured=r.secured.includes(id);
      let state=selected?'selected':'';
      if(r.final || r.needsRetry) state=selected?(correct?'correct':'incorrect'):(r.final&&correct?'missed':'');
      else if(secured) state='correct secured';
      const marker=state.includes('correct')&&!state.includes('incorrect')?'check':state==='incorrect'?'close':state==='missed'?'check':selected?'check':null;
      return `<button class="v3-answer ${state}" type="button" data-v3="answer" data-id="${id}" aria-pressed="${selected}" aria-label="${E(getAnimal(id).name)}${state==='correct'?', correct':state==='incorrect'?', try another':state==='missed'?', also belongs':''}" ${r.final||r.needsRetry||secured?'disabled':''}>${imgMarkup(getAnimal(id))}<strong>${E(getAnimal(id).name)}</strong><span class="v3-answer-marker">${marker?v3Icon(marker):''}</span>${r.final&&correct?`<span class="v3-answer-trait">${v3Asset(c.icon)}</span>`:''}</button>`;
    }).join('')}</div>
    <div class="v3-round-footer ${feedback}" aria-live="polite">
      <div class="v3-feedback"><div class="v3-answer-slots" aria-label="${gradedCount} of ${r.answers.length} correct answers identified">${r.answers.map((_,i)=>`<span class="${i<gradedCount?'filled':''}">${i<gradedCount?v3Icon('check'):'?'}</span>`).join('')}</div><div><strong>${E(status)}</strong><small>${r.final?'Tap the eye to see why.':r.needsRetry?'Your green answers stay. Look for the rest.':'Choose, then tap the green check.'}</small></div></div>
      <div class="v3-board-actions">${r.final?`<button class="v3-circle" data-v3="explain" aria-label="See why these animals belong">${v3Icon('eye')}</button><button class="v3-check-button" data-v3="next-round" aria-label="Next activity">${v3Icon('arrow')}<span>Next</span></button>`:r.needsRetry?`<button class="v3-check-button retry" data-v3="retry-round" aria-label="Try again, one attempt left">${v3Icon('retry')}<span>Try again</span></button>`:`<div class="v3-tries" aria-label="${2-r.attempts} attempts left"><i class="${r.attempts<1?'available':''}"></i><i class="${r.attempts<2?'available':''}"></i></div><button class="v3-check-button" data-v3="check-round" ${!r.selected.length||r.revision===r.lastCheckedRevision?'disabled':''} aria-label="Check selected animals">${v3Icon('check')}<span>Check</span></button>`}</div>
    </div>
  </section>`);
}
async function checkLearningRound(){
  const r=learningRound;if(!r||r.final||r.needsRetry||learningBusy||!r.selected.length||r.lastCheckedRevision===r.revision)return;
  learningBusy=true;
  try{
    r.lastCheckedRevision=r.revision;r.attempts+=1;
    r.wrong=r.selected.filter(id=>!r.answers.includes(id));
    r.secured=r.selected.filter(id=>r.answers.includes(id));
    r.success=!r.wrong.length && r.secured.length===r.answers.length;
    r.final=r.success||r.attempts>=2;r.needsRetry=!r.final;
    if(r.final) await recordLearningResult(r);
    renderLearning();
  } finally {learningBusy=false;}
}
async function recordLearningResult(r){
  if(r.recorded)return;r.recorded=true;
  const now=new Date().toISOString(),key=r.conceptId,old=appState.learning.concepts[key]||{};
  const independent=r.success&&r.attempts===1&&!r.hadDemonstration&&!r.usedHint;
  const outcome=independent?'independent':r.success?'supported':'reviewed';
  appState.learning.concepts[key]={...old,rounds:(old.rounds||0)+1,independent:(old.independent||0)+(independent?1:0),supported:(old.supported||0)+(outcome==='supported'?1:0),reviewed:(old.reviewed||0)+(outcome==='reviewed'?1:0),lastSeen:now,lastOutcome:outcome};
  appState.learning.history=[...(appState.learning.history||[]),{id:r.id,conceptId:key,at:now,attempts:r.attempts,outcome,optionIds:r.options,mode:appState.preferences.mode}].slice(-120);
  if(r.success)appState.quizWins=(appState.quizWins||0)+1;
  learningSession.completed++;learningSession.concepts.push(key);
  await saveState();
}
function renderLearningFinish(){
  shell(`<section class="v3-finish">${v3Asset('action-look-closely')}<p class="eyebrow">A good place to pause</p><h1>Take your curiosity outside.</h1><p>You explored ${learningSession.completed} connections. Look for one in the real world with a grown-up.</p><div class="actions center"><button class="btn green" data-route="home">${v3Icon('check')} Back to base camp</button><button class="btn ghost" data-v3="more-play">${v3Icon('retry')} Explore another idea</button></div></section>`);
}
function openV3Dialog(html,label='Animal Quest'){
  closeV3Dialog();const d=document.createElement('dialog');d.id='v3-dialog';d.className='v3-dialog';d.setAttribute('aria-label',label);d.innerHTML=`<button class="v3-dialog-close v3-circle" data-v3="close-dialog" aria-label="Close">${v3Icon('close')}</button>${html}`;document.body.appendChild(d);if(d.showModal)d.showModal();else d.setAttribute('open','');d.addEventListener('click',e=>{if(e.target===d)closeV3Dialog();});
}
function closeV3Dialog(){const d=document.getElementById('v3-dialog');if(d){d.close?.();d.remove();}}
function learningSummaryMarkup(){
  const concepts=Object.entries(appState.learning.concepts).map(([id,stats])=>({c:conceptById(id),stats})).filter(x=>x.c);
  return `<section class="v3-parent-learning"><h2>Learning, not just scores</h2><p>These are local practice observations for this shared explorer profile, not an assessment of one child. A demonstrated or hinted answer is recorded as supported, never independent.</p><div class="table-wrap"><table><thead><tr><th>Concept</th><th>Independent</th><th>Supported</th><th>Reviewed together</th><th>Last practiced</th></tr></thead><tbody>${concepts.map(({c,stats:s})=>`<tr><td>${E(c.title)}</td><td>${s.independent||0}</td><td>${s.supported||0}</td><td>${s.reviewed||0}</td><td>${E(formatDate(s.lastSeen))}</td></tr>`).join('')||'<tr><td colspan="5">No completed activities yet. Start in Learn & Play.</td></tr>'}</tbody></table></div><p>Size comparisons use clearly different grown-up animals, not exact measurements. Habitat activities use representative examples, not exclusive homes. Handmade animals stay out of assessed activities until their learning content is reviewed.</p></section>`;
}
document.addEventListener('click',async event=>{
  const b=event.target.closest('[data-v3]');if(!b||b.disabled)return;
  event.preventDefault();const action=b.dataset.v3;
  try{
    if(action==='mode') {appState.preferences.mode=b.dataset.value;await saveState();renderRoute();return;}
    if(action==='topic'){return setRoute('explorerClub',{topic:b.dataset.topic});}
    if(action==='start'){learningSession={completed:0,concepts:[]};return startLearning(b.dataset.topic||'','',b.dataset.guided!=='false');}
    if(action==='concept'){learningSession={completed:0,concepts:[]};return startLearning('',b.dataset.id,true);}
    if(action==='exit-round'){return setRoute('explorerClub',{topic:learningRound?.topic});}
    if(action==='play-round'){learningRound.phase='play';return renderLearning();}
    if(action==='answer'){
      const r=learningRound;if(!r||r.final||r.needsRetry||r.secured.includes(b.dataset.id))return;
      const id=b.dataset.id;r.selected=r.selected.includes(id)?r.selected.filter(x=>x!==id):[...r.selected,id];r.revision++;return renderLearning();
    }
    if(action==='check-round')return await checkLearningRound();
    if(action==='retry-round'){
      const r=learningRound;if(!r||!r.needsRetry)return;const removedWrong=r.wrong.length>0;
      r.selected=[...r.secured];r.wrong=[];r.needsRetry=false;
      // An explicit retry can remove wrong selections. Otherwise require a new choice.
      if(removedWrong)r.revision++;return renderLearning();
    }
    if(action==='round-hint'){learningRound.usedHint=true;learningRound.hadDemonstration=true;learningRound.phase='look';await markExposure(learningRound.conceptId);return renderLearning();}
    if(action==='explain'){learningRound.phase='explain';return renderLearning();}
    if(action==='back-board'){learningRound.phase='play';return renderLearning();}
    if(action==='next-round'){if(learningSession.completed>=3){currentRoute='learningFinish';return renderLearningFinish();}return startLearning(learningRound.topic,'',true);}
    if(action==='more-play'){learningSession={completed:0,concepts:[]};return setRoute('explorerClub');}
    if(action==='demo'){b.classList.toggle('inspected');return;}
    if(action==='close-dialog')return closeV3Dialog();
    if(action==='favorite')return await toggleFavorite(b.dataset.id);
    if(action==='companion')return await chooseCompanion(b.dataset.id);
    if(action==='detail-tab'){routeParams.tab=b.dataset.tab;return renderDetail(routeParams.id);}
    if(action==='learn-animal'){
      const pool=eligibleConcepts(b.dataset.topic).filter(c=>c.matches.includes(b.dataset.id)||c.referenceAnimal===b.dataset.id);
      if(!pool.length)return setRoute('explorerClub',{topic:b.dataset.topic});
      return startLearning('',pool[0].id,true);
    }
    if(action==='backup-full')return await exportFullBackup();
    if(action==='restore')return document.getElementById('restoreBackupInput')?.click();
    if(action==='delete-guarded')return requestDeleteDiscovery(b.dataset.id);
    if(action==='confirm-delete')return await commitDeleteDiscovery(b.dataset.id);
    if(action==='update-app')return await applyAppUpdate();
  }catch(error){console.error(error);toast('Could not save this change. Free some device space and try again.');}
});
