/* v3.01: local learning engine. Modes affect presentation, never answers or attempts. */
const V3_TOPICS = [
  {id:'size', title:'Size & comparison', short:'Size', icon:'topic-size', color:'peach', caption:'Compare sizes beside an explorer.'},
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
    message:'<path d="M4 3h16v13H9l-5 5V3Z"/><path d="M8 7h8M8 11h5"/>',
    target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
    copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',
    share:'<circle cx="5" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8 10 7-4M8 14l7 4"/>'
  };
  return `<svg class="v3-svg ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.star}</svg>`;
}
// v3.05: one visual-first presentation. Legacy preferences remain in backups.
function pictureMode() { return false; }
function modeSwitch() { return ''; }

/* v3.04: one board, continuous questions, disjoint examples, no answer leakage. */
const SIZE_BANDS = ['tiny','small','medium','big','huge'];
function conceptById(id) { return [...window.LEARNING_CONTENT.concepts,...(window.LEARNING_CONTENT.legacyConcepts||[])].find(c=>c.id===id); }
function conceptPool(c) {
 const found=new Set(allAnimals().filter(a=>isUnlocked(a.id)&&a.isBaseline!==false).map(a=>a.id));
 const cueIds=new Set(c.cueAnimalIds||[]);
 const allowed=id=>found.has(id)&&!cueIds.has(id)&&(c.topic!=='size'||isSizeAssessmentAnimal(id));
 return {positive:c.matches.filter(id=>allowed(id)&&(c.topic!=='size'||isSizeAssessmentAnimal(id,c.sizeBand))),negative:c.contrasts.filter(id=>allowed(id)&&(c.topic!=='size'||!isSizeAssessmentAnimal(id,c.sizeBand))),referenceReady:true};
}
function conceptEligible(c) {
 const p=conceptPool(c);
 if(!p.positive.length||!p.negative.length||p.positive.length+p.negative.length<3)return false;
 // A family question must have a meaningful example outside the answer board.
 if(c.topic==='family'&&!c.matches.some(id=>getAnimal(id)&&(!p.positive.includes(id)||(p.positive.length>1&&p.positive.length+p.negative.length>=4))))return false;
 return true;
}
function eligibleConcepts(topic) { return window.LEARNING_CONTENT.concepts.filter(c=>(!topic||c.topic===topic)&&conceptEligible(c)); }
function topicInfo(id) { return V3_TOPICS.find(t=>t.id===id)||V3_TOPICS[0]; }
function randomize(list) { const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a; }
function miniAnimal(id,cls='') { const a=getAnimal(id);return a?`<span class="v3-mini-animal ${cls}">${imgMarkup(a)}<small>${E(a.name)}</small></span>`:''; }
function sizeBandFor(a) { return a?.sizeLearning?.band || ({Tiny:'tiny',Small:'small',Medium:'medium',Large:'big',Huge:'huge'}[a?.size]) || null; }
function sizeScene(band,active=true,guide='boy') {
 const label=band?band[0].toUpperCase()+band.slice(1):'Varies';
 return `<div class="v304-size-scene ${active?'target':'contrast'} band-${E(band||'medium')}" aria-label="${E(label)}: ${active?'target size':'comparison size'}, beside the same explorer. Illustrated groups, not exact measurements."><span class="v305-size-role">${active?v3Icon('target')+' Find this size':'Compare'}</span><div class="v304-size-ground"><img src="./assets/v304/characters/explorer-${guide==='girl'?'girl':'boy'}.webp" alt="Same explorer reference"><span class="v304-size-shape" aria-hidden="true"></span><span class="v305-size-extent" aria-hidden="true"></span>${band==='tiny'?'<svg class="v305-magnify-line" viewBox="0 0 150 100" aria-hidden="true"><path d="M64 96 L102 60"/></svg><span class="v304-tiny-lens" aria-label="Enlarged view of the tiny shape"><i></i></span>':''}</div><strong>${E(label)}</strong></div>`;
}
function sizeCardMarkup(a) {
 const eligible=a.sizeLearning?.eligible===true,band=eligible?sizeBandFor(a):null,m=a.adultMeasurement;
 return `<h2>Size at a glance</h2>${sizeOverviewMarkup(band)}<p>${eligible?'Our '+E(band)+' examples belong in this broad journal group.':'Sizes vary. This animal is not graded in size questions.'}</p><small>One fixed explorer shows the order of our groups, not exact animal dimensions. Stickers are enlarged for tapping.</small>${!eligible||m?`<details class="v306-data-note"><summary>Grown-up size note</summary><p>${E(a.sizeLearning?.note||'This broad animal card does not have a reviewed size boundary.')}</p>${m?`<p>${E(m.example)}: ${m.minCm}-${m.maxCm} cm, ${E(m.measure)}. This is not a measurement of your discovery.</p>`:''}<p>Journal label: ${E(a.size)}. It is not a scientific size category.</p></details>`:''}`;
}
function topicVisual(t) { return `<div class="v3-topic-art">${v3Asset(t.icon)}</div>`; }
function renderLearningHub() {
 if(routeParams.tab==='badges')return shell(`<section class="v3-page-head"><h1>Explorer badges</h1><button class="btn" data-route="explorerClub">${v3Icon('back')} Play</button></section><div class="badge-album badge-album-v203">${earnedBadges().map(badgeCard).join('')}</div>`);
 const available=eligibleConcepts();
 shell(`<section class="v304-play-home"><header class="v3-page-head"><div><p class="eyebrow">Explorer club</p><h1>Find the connection.</h1></div>${modeSwitch()}</header><button class="v304-start-play" data-v3="start" aria-label="Play mixed learning questions">${v3Asset('activity-multi-select')}<span>${v3Icon('arrow')} Play</span></button>${!available.length?'<p>Discover three or more animals with different characteristics to start a game. No animals are unlocked by playing.</p>':''}<div class="v3-section-title"><h2>Or choose an adventure</h2><button class="v3-text-button" data-route="explorerClub" data-tab="badges">${v3Icon('star')} Badges</button></div><div class="v3-topic-grid">${V3_TOPICS.map(t=>`<button class="v3-topic-tile tone-${t.color}" data-v3="start" data-topic="${t.id}" aria-label="Play ${E(t.title)}">${topicVisual(t)}<strong>${E(t.short)}</strong>${v3Icon('arrow')}</button>`).join('')}</div>${learningRound&&!learningRound.final?'<button class="btn green" data-route="learning">Continue current question</button>':''}<p class="v3-footnote">Pictures and short questions work together. Examples may show unseen animals without unlocking their cards. No timers or streaks.</p></section>`);
}
function showConceptRequirements(c) {
 const proposed=(c?[...c.matches,...c.contrasts]:['cat','rabbit','pigeon','ant']).filter(id=>!isUnlocked(id)).slice(0,4);
 openV3Dialog(`<h2>A few discoveries first</h2><div class="v3-dialog-animals">${proposed.map(id=>`<span class="v3-locked-mini">${miniAnimal(id)}</span>`).join('')}</div><p>We need at least three discovered animals with a useful comparison. These are suggestions, not automatic unlocks.</p><button class="btn green" data-v3="close-dialog">${v3Icon('check')} Back</button>`,'More discoveries needed');
}
async function markExposure(id) { const old=appState.learning.concepts[id];appState.learning.concepts[id]={...(old||{}),exposures:(old?.exposures||0)+1};try{await saveState();}catch(error){if(old)appState.learning.concepts[id]=old;else delete appState.learning.concepts[id];throw error;} }
async function startLearning(topic='',id='',guided=false) {
 const available=eligibleConcepts(topic);let c=id?conceptById(id):null;
 if(!c){
  // Shuffle ties so a mixed game does not always start with the same subject.
  const candidates=randomize(available).sort((a,b)=>{
   const sa=appState.learning.concepts[a.id]||{},sb=appState.learning.concepts[b.id]||{};
   return Number(learningSession.concepts?.includes(a.id))-Number(learningSession.concepts?.includes(b.id)) || (sa.rounds||0)-(sb.rounds||0);
  });c=candidates[0];
 }
 if(!c||c.retired||!conceptEligible(c))return showConceptRequirements(c);
 const p=conceptPool(c);
 // Reserve meaningful catalog examples BEFORE constructing the board. Family cues
 // prefer two relatives and never repeat any answer-board animal (even a distractor).
 const reserve=[];
 const desired=c.topic==='family'?2:1;
 const candidates=[...randomize(c.matches.filter(id=>getAnimal(id)&&!p.positive.includes(id))),...randomize(p.positive)];
 for(const id of candidates){
   if(reserve.length>=desired)break;
   const remaining=p.positive.filter(x=>!reserve.includes(x)&&x!==id);
   if(!p.positive.includes(id)||(remaining.length>=1&&remaining.length+p.negative.length>=3))reserve.push(id);
 }
 const positive=p.positive.filter(id=>!reserve.includes(id)),total=positive.length+p.negative.length;
 const maxChoices=innerHeight<735||innerWidth<360?4:6;
 const count=Math.min(maxChoices,total>=6?6:total>=4?4:3);
 let n=Math.min(positive.length,count===6?3:2);n=Math.max(n,count-p.negative.length);n=Math.min(n,count-1);
 const answers=randomize(positive).slice(0,n),options=randomize([...answers,...randomize(p.negative).slice(0,count-n)]);
 const examples=[...reserve,...randomize(c.matches)].filter((id,i,arr)=>id&&arr.indexOf(id)===i&&!options.includes(id)&&getAnimal(id)).slice(0,2);
 const intro=guided||!(appState.learning.concepts[c.id]?.exposures>0);
 learningRound={id:uid('round'),conceptId:c.id,topic:c.topic,topicFilter:topic,guide:learningSession.completed%2?'girl':'boy',options,answers,exampleIds:examples,selected:[],secured:[],wrong:[],attempts:0,revision:0,lastCheckedRevision:-1,phase:'play',final:false,success:false,needsRetry:false,usedHint:false,hadDemonstration:intro||c.topic==='family',showHint:false,recorded:false,startedAt:new Date().toISOString()};
 if(intro)await markExposure(c.id);
 setRoute('learning');
}
function roundPrompt(c) {
 const r=learningRound;
 if(c.topic==='size')return sizeOverviewMarkup(c.sizeBand,r.guide);
 if(c.topic==='family'){
  const broad=c.id.startsWith('group-');
  return `<div class="v305-family-cue ${broad?'broad-group v306-broad-group':''}" aria-label="Examples of ${E(c.title)}; these animals are not on the answer board">
  ${broad?reviewedGroupCue(c):''}
  <div class="v305-reference-group"><div class="v305-reference-animals">${r.exampleIds.map(id=>miniAnimal(id)).join('')}</div><span class="v305-family-bracket" aria-hidden="true"></span><small>${broad?'Same animal group':'Related kinds of animals'}</small></div>
  <span class="v305-find-others">${v3Icon('eye')}<small>Find others below</small></span></div>`;
 }
 if(c.topic==='food')return `<div class="v305-topic-cue v306-food-question">${feedingCue(c.icon,c.cueLabel||c.title)}<div class="v305-cue-caption"><strong>${E(c.cueLabel||c.title)}</strong><span>${c.id==='nectar-food'?'Who drinks this?':'Who eats this?'}</span></div><span class="v305-cue-direction" aria-hidden="true">${v3Icon('hand')}</span></div>`;
 return `<div class="v305-topic-cue"><div class="v305-cue-art">${v3Asset(c.icon)}</div><div class="v305-cue-caption"><strong>${E(c.cueLabel||c.title)}</strong><span>Who lives here?</span></div><span class="v305-cue-direction" aria-hidden="true">${v3Icon('hand')}</span></div>`;
}
function lessonExamples(c,final=false) {
 const r=learningRound,ids=final?r.answers:r.exampleIds;
 const visual=c.topic==='food'?feedingCue(c.icon,c.cueLabel):c.id.startsWith('group-')?reviewedGroupCue(c,true):v3Asset(c.icon);
 return `<div class="v304-inline-examples v306-help-examples"><span class="v304-example-feature">${visual}</span><span class="v304-target-link" aria-hidden="true">&#8596;</span>${ids.map(id=>miniAnimal(id)).join('')}${!ids.length?`<span class="v304-demonstrate-tap">${v3Icon('hand')}${v3Icon('check')}</span>`:''}<span class="v304-example-note">${final?'These belong':'Different examples'}</span></div>`;
}
function answerSlots(r) {
 const ids=r.final?r.answers:r.selected,n=r.answers.length,overflow=Math.max(0,ids.length-n);
 const label=r.final?`${n} matching animals`:`Find ${n} animals. ${ids.length} selected. ${overflow?'More selections than spaces.':''}`;
 const pick=(id,i)=>{
  const correct=r.final||r.secured.includes(id),wrong=!r.final&&r.wrong.includes(id);
  const state=correct?'correct':wrong?'incorrect':'picked';
  const content=`${imgMarkup(getAnimal(id))}<span class="v305-pick-mark" aria-hidden="true">${correct?v3Icon('check'):wrong?v3Icon('close'):'<i></i>'}</span>`;
  const extra=i>=n?' extra':'';
  return !r.final&&!correct?`<button class="v305-pick ${state}${extra}" data-v3="answer" data-id="${id}" aria-label="Deselect ${E(getAnimal(id).name)}">${content}</button>`:`<span class="v305-pick ${state}${extra}" aria-label="${E(getAnimal(id).name)}, correct">${content}</span>`;
 };
 // Only selection count affects empty spaces before Check. Never consult the answer IDs here.
 const missing=Math.max(0,n-ids.length);
 return `<div class="v306-answer-guide ${overflow?'has-overflow':''}" role="group" aria-label="${label}" data-expected="${n}"><div class="v3-answer-slots v305-picks v306-slots">${ids.map(pick).join('')}${Array.from({length:missing},(_,i)=>`<span class="v305-empty-pick" aria-label="Empty answer space ${ids.length+i+1} of ${n}">?</span>`).join('')}</div>${overflow?`<small class="v306-overflow" role="status">${overflow} extra ${overflow===1?'pick':'picks'} - tap to change</small>`:''}</div>`;
}
function renderLearning() {
 if(!learningRound)return setRoute('explorerClub');
 const r=learningRound,c=conceptById(r.conceptId);
 if(!c||r.options.some(id=>!isUnlocked(id))){learningRound=null;return setRoute('explorerClub');}
 const feedback=r.final?(r.success?'success':'reveal'):r.attempts?'almost':'';
 const status=r.final?(r.success?'You found them!':'Here are the matches.'):r.attempts?(r.wrong.length?'Change the red choices.':'Good find. Look for more!'):(r.selected.length?'Your picks. Ready to check?':`Find ${r.answers.length} ${r.answers.length===1?'animal':'animals'}.`);
 const focused=document.activeElement?.closest('[data-v3]');
 const focusKey=focused?{action:focused.dataset.v3,id:focused.dataset.id}:null;
 shell(`<section class="v3-playboard v304-board v305-board v306-board choices-${r.options.length} topic-${c.topic} ${feedback}" aria-label="Learning activity">
 <div class="v3-learning-top"><button class="v3-circle" data-v3="exit-round" aria-label="Pause and choose learning topics">${v3Icon('back')}</button><div class="v3-session-dots" aria-label="${learningSession.completed} questions completed">${Array.from({length:5},(_,i)=>`<i class="${i<(learningSession.completed%5)?'done':''}"></i>`).join('')}</div><span class="v305-play-label">Learn & Play</span></div>
 <div class="v304-question" aria-label="${E(c.question)}"><div class="v304-question-copy"><h1 tabindex="-1">${E(c.question)}</h1><button class="v3-circle" data-v3="round-hint" aria-label="See an example and explanation">${v3Icon('eye')}</button></div>${roundPrompt(c)}</div>
 <div class="v3-options count-${r.options.length}" role="group" aria-label="Animal answer choices">${r.options.map(id=>{
  const selected=r.selected.includes(id),correct=r.answers.includes(id),secured=r.secured.includes(id);
  let state=secured?'correct secured':r.wrong.includes(id)&&selected?'incorrect':selected?'selected':'';
  if(r.final)state=correct?(selected?'correct':'missed'):selected?'incorrect':'';
  const mark=state==='incorrect'?'close':state.includes('correct')||state==='missed'?'check':null;
  const verbal=secured?'correct':state==='incorrect'?'change this choice':state==='missed'?'correct answer revealed':selected?'selected, not checked':'not selected';
  return `<button type="button" class="v3-answer ${state}" data-v3="answer" data-id="${id}" aria-pressed="${selected}" aria-label="${E(getAnimal(id).name)}, ${verbal}" ${r.final||secured?'disabled':''}><span class="v305-animal-window">${imgMarkup(getAnimal(id))}</span><span class="v305-selection-strip"><strong>${E(getAnimal(id).name)}</strong><span class="v3-answer-marker">${mark?v3Icon(mark):selected?'<i class="v305-selected-dot"></i>':''}</span></span></button>`;
 }).join('')}</div>
 <div class="v3-round-footer ${feedback}"><div class="v3-feedback"><strong class="v305-feedback-status" role="status" aria-live="polite">${E(status)}</strong>${answerSlots(r)}</div><div class="v3-board-actions">${r.final?`<button class="v3-circle" data-v3="explain" aria-label="Look at the connection">${v3Icon('eye')}</button><button class="v3-check-button next" data-v3="next-round" aria-label="Next question">${v3Icon('arrow')}<span>Next</span></button>`:`<div class="v3-tries" aria-label="${2-r.attempts} tries remaining"><i class="${r.attempts<1?'available':''}"></i><i class="${r.attempts<2?'available':''}"></i></div><button class="v3-check-button" data-v3="check-round" aria-label="Check selected animals" ${!r.selected.length||r.revision===r.lastCheckedRevision?'disabled':''}>${v3Icon('check')}<span>Check</span></button>`}</div></div>
 ${r.final?`<div class="v305-explanation"><p>${E(c.explain)}</p>${learningSession.completed%5===0?'<button class="v3-text-button" data-route="home">Take a break</button>':''}</div>`:''}</section>`);
 if(focusKey){const btn=[...document.querySelectorAll('[data-v3]')].find(el=>el.dataset.v3===focusKey.action&&el.dataset.id===focusKey.id&&!el.disabled);(btn||document.querySelector('[data-v3="next-round"]')||document.querySelector('[data-v3="check-round"]:not(:disabled)')||document.querySelector('.v304-question h1'))?.focus({preventScroll:true});}
}
async function checkLearningRound(){
 const r=learningRound;if(!r||r.final||learningBusy||!r.selected.length||r.lastCheckedRevision===r.revision)return;
 learningBusy=true;
 try{
  r.lastCheckedRevision=r.revision;r.attempts++;
  r.wrong=r.selected.filter(id=>!r.answers.includes(id));r.secured=r.selected.filter(id=>r.answers.includes(id));
  r.success=!r.wrong.length&&r.secured.length===r.answers.length;r.final=r.success||r.attempts>=2;r.needsRetry=!r.final;
  r.showHint=false;
  if(r.final)await recordLearningResult(r);
  renderLearning();
 }catch(error){renderLearning();throw error;}finally{learningBusy=false;}
}
async function recordLearningResult(r){
 if(r.recorded)return;
 const previous=JSON.parse(JSON.stringify({learning:appState.learning,quizWins:appState.quizWins}));
 const now=new Date().toISOString(),key=r.conceptId,old=appState.learning.concepts[key]||{};
 const independent=r.success&&r.attempts===1&&!r.hadDemonstration&&!r.usedHint;
 const outcome=independent?'independent':r.success?'supported':'reviewed';
 appState.learning.concepts[key]={...old,rounds:(old.rounds||0)+1,independent:(old.independent||0)+(independent?1:0),supported:(old.supported||0)+(outcome==='supported'?1:0),reviewed:(old.reviewed||0)+(outcome==='reviewed'?1:0),lastSeen:now,lastOutcome:outcome};
 appState.learning.history=[...(appState.learning.history||[]),{id:r.id,conceptId:key,at:now,attempts:r.attempts,outcome,optionIds:r.options,exampleIds:r.exampleIds,mode:'visual-text',appVersion:APP_VERSION,contentRevision:conceptById(key)?.contentRevision||'v3.06-cues'}].slice(-120);
 if(r.success)appState.quizWins=(appState.quizWins||0)+1;
 try{await saveState();r.recorded=true;learningSession.completed++;learningSession.concepts.push(key);}catch(e){appState.learning=previous.learning;appState.quizWins=previous.quizWins;r.recorded=false;throw e;}
}
function renderLearningFinish(){return setRoute('explorerClub');}
function openV3Dialog(html,label='Animal Quest'){
  closeV3Dialog();const d=document.createElement('dialog');d.id='v3-dialog';d.className='v3-dialog';d.setAttribute('aria-label',label);d.innerHTML=`<button class="v3-dialog-close v3-circle" data-v3="close-dialog" aria-label="Close">${v3Icon('close')}</button>${html}`;document.body.appendChild(d);if(d.showModal)d.showModal();else d.setAttribute('open','');d.addEventListener('click',e=>{if(e.target===d)closeV3Dialog();});
}
function closeV3Dialog(){const d=document.getElementById('v3-dialog');if(d){d.close?.();d.remove();}}
function learningSummaryMarkup(){
  const concepts=Object.entries(appState.learning.concepts).map(([id,stats])=>({c:conceptById(id),stats})).filter(x=>x.c);
  return `<section class="v3-parent-learning"><h2>Learning, not just scores</h2><p>These are local practice observations for this shared explorer profile, not an assessment of one child. A demonstrated or hinted answer is recorded as supported, never independent.</p><div class="table-wrap"><table><thead><tr><th>Concept</th><th>Independent</th><th>Supported</th><th>Reviewed together</th><th>Last practiced</th></tr></thead><tbody>${concepts.map(({c,stats:s})=>`<tr><td>${E(c.title)}</td><td>${s.independent||0}</td><td>${s.supported||0}</td><td>${s.reviewed||0}</td><td>${E(formatDate(s.lastSeen))}</td></tr>`).join('')||'<tr><td colspan="5">No completed activities yet. Start in Learn & Play.</td></tr>'}</tbody></table></div><p>Size bands use selected grown-up examples. The person reference is schematic, not a measuring ruler. Some broad animal cards are excluded. Habitat activities use representative examples, not exclusive homes. Handmade animals stay out of assessed activities until their learning content is reviewed.</p></section>`;
}
document.addEventListener('click',async event=>{
 const b=event.target.closest('[data-v3]');if(!b||b.disabled)return;event.preventDefault();
 const action=b.dataset.v3;
 try{
    if(action==='start'||action==='more-play'){if(action==='start'&&!b.dataset.topic&&learningRound&&!learningRound.final)return setRoute('learning');learningSession={completed:0,concepts:[]};return await startLearning(b.dataset.topic||'','',false);}
  if(action==='topic')return setRoute('explorerClub',{topic:b.dataset.topic});
  if(action==='concept'){learningSession={completed:0,concepts:[]};return await startLearning('',b.dataset.id,false);}
  if(action==='exit-round')return setRoute('explorerClub');
  if(action==='answer'){
   const r=learningRound,id=b.dataset.id;if(!r||r.final||learningBusy||r.secured.includes(id))return;
   r.selected=r.selected.includes(id)?r.selected.filter(x=>x!==id):[...r.selected,id];r.wrong=r.wrong.filter(x=>r.selected.includes(x));r.revision++;return renderLearning();
  }
  if(action==='check-round')return await checkLearningRound();
  if(action==='round-hint'){
   const r=learningRound;if(!r)return;
   r.usedHint=true;r.hadDemonstration=true;await markExposure(r.conceptId);
   const c=conceptById(r.conceptId);
   openV3Dialog(`<h2>${E(c.title)}</h2>${c.topic==='size'?roundPrompt(c):''}${lessonExamples(c)}<p>${E(c.hint)}</p><p>Tap all animals that belong, then press the check. Examples here are not choices on your board.</p><button class="btn green" data-v3="close-dialog">${v3Icon('back')} Keep playing</button>`,'An example, not the answer');return;
  }
  if(action==='explain'){const c=conceptById(learningRound.conceptId);openV3Dialog(`<h2>${E(c.title)}</h2>${lessonExamples(c,true)}<p>${E(c.explain)}</p><button class="btn green" data-v3="close-dialog">${v3Icon('check')}</button>`,'Why these animals belong');return;}
  if(action==='next-round'){if(learningRound&&!learningRound.recorded)await recordLearningResult(learningRound);return await startLearning(learningRound?.topicFilter||'','',false);}
  if(action==='close-dialog')return closeV3Dialog();
  if(action==='favorite')return await toggleFavorite(b.dataset.id);
  if(action==='companion')return await chooseCompanion(b.dataset.id);
  if(action==='detail-tab'){routeParams.tab=b.dataset.tab;return renderDetail(routeParams.id);}
  if(action==='learn-animal'){
   const pool=eligibleConcepts(b.dataset.topic).filter(c=>c.matches.includes(b.dataset.id));
   learningSession={completed:0,concepts:[]};return await startLearning(b.dataset.topic,pool[0]?.id||'',false);
  }
  if(action==='photo-zoom'){const d=discoveryFor(b.dataset.id);if(d?.latestPhoto)openV3Dialog(`<img class="v304-full-photo" src="${E(d.latestPhoto)}" alt="Your discovery photograph">`,'Discovery photo');return;}
  if(action==='backup-full')return await exportFullBackup();
  if(action==='restore')return document.getElementById('restoreBackupInput')?.click();
  if(action==='delete-guarded')return requestDeleteDiscovery(b.dataset.id);
  if(action==='confirm-delete')return await commitDeleteDiscovery(b.dataset.id);
  if(action==='update-app')return await applyAppUpdate();
 }catch(error){console.error(error);toast('Could not save this change. Your previous saved journal is safe. Try again.');}
});
