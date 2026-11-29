/* v3.08 parental question allowance: separate from the game's five-round rhythm.
   No calendar reset. Only the grown-up workflow changes or restarts the allowance. */
let playControlBusy=false;
function playAllowance(state=appState){return AQPlayLimits.status(state.learning?.playControl);}
function playLimitReached(){return playAllowance().reached;}
function playLimitProgressMarkup(){
 const p=playAllowance();if(!p.enabled)return `<div class="v3-session-dots" aria-label="${learningSession.completed} questions completed">${Array.from({length:5},(_,i)=>`<i class="${i<(learningSession.completed%5)?'done':''}"></i>`).join('')}</div>`;
 const done=Math.min(p.completed,p.limit),pct=Math.round(done/p.limit*100);
 return `<div class="v308-play-progress" aria-label="${done} of ${p.limit} questions completed; ${p.remaining} remaining"><div><strong>${done} / ${p.limit}</strong><span>${v3Icon('target')} Adventure</span></div><div class="v308-track" role="progressbar" aria-label="Questions completed" aria-valuemin="0" aria-valuemax="${p.limit}" aria-valuenow="${done}"><i style="width:${pct}%"></i></div></div>`;
}
function playLimitShortcutMarkup(){
 const p=playAllowance();return `<section class="v308-parent-shortcut"><span>${v3Icon('lock')}</span><div><strong>Quiz play length</strong><p>${p.enabled?`${p.completed} completed; ${p.remaining} of ${p.limit} questions left in this adventure.`:'Choose a question limit and end with a real-world adventure.'}</p></div><button class="btn ghost" data-route="parent" data-tab="play">${v3Icon('lock')} Set play length</button></section>`;
}
function renderPlayComplete(){
 const p=playAllowance();if(!p.reached)return setRoute('explorerClub');
 const companion=getAnimal(appState.companionId),art=companion&&isUnlocked(companion.id)?imgMarkup(companion):'<img src="./assets/v304/characters/explorer-boy.webp" alt="A happy explorer ready for a new adventure">';
 const r=learningRound?.final?learningRound:null;
 shell(`<section class="v308-finish" aria-labelledby="v308-finish-title"><div class="v308-finish-art"><span class="v308-finish-star one" aria-hidden="true">${v3Icon('star')}</span>${art}<span class="v308-finish-star two" aria-hidden="true">${v3Icon('star')}</span><span class="v308-finish-check">${v3Icon('check')}</span></div>
 <p class="eyebrow">ADVENTURE COMPLETE</p><h1 id="v308-finish-title" tabindex="-1">Time to keep exploring!</h1><p class="v308-finish-copy">You finished ${p.completed} ${p.completed===1?'question':'questions'}. There are more animal friends to notice in the real world.</p>
 <div class="v308-finish-progress">${playLimitProgressMarkup()}</div>

 <p class="v308-outdoors">Look around with a grown-up, or enjoy your journal.</p>
 <div class="v308-finish-actions"><button data-route="discover" class="v308-picture-action"><img src="./assets/nav/nav-camera.webp" alt=""><span>Discover animals</span>${v3Icon('arrow')}</button><button data-route="journal" class="v308-picture-action"><img src="./assets/nav/nav-journal.webp" alt=""><span>My journal</span>${v3Icon('arrow')}</button></div>
 <button class="v3-text-button" data-route="home">${v3Icon('back')} Back to base camp</button>
 <div class="v308-adult-end"><button class="btn ghost" data-route="parent" data-tab="play">${v3Icon('lock')} Grown-up: play settings</button><small>A grown-up can add questions or start another adventure.</small></div> ${r?`<section class="v308-last-result"><strong>${r.success?'You found the matches!':'Here are the matches we explored.'}</strong><div>${r.answers.map(id=>miniAnimal(id)).join('')}</div><button class="v3-text-button" data-v3="explain">${v3Icon('eye')} See why they belong</button></section>`:''}</section>`);
 document.querySelector('#v308-finish-title')?.focus({preventScroll:true});
}
function parentPlayControlsMarkup(){
 const p=playAllowance();
 return `<section class="v308-parent-controls" aria-labelledby="v308-parent-heading"><div class="v308-parent-heading">${v3Icon('lock')}<div><h2 id="v308-parent-heading">Quiz play length</h2><p>A gentle stopping point for Learn & Play. Discovering animals and the journal are always available.</p></div></div>
 <div class="v308-parent-status ${p.reached?'finished':''}" role="status"><strong>${p.reached?'Adventure complete':p.enabled?'Question limit is on':'No question cap'}</strong><span>${p.completed} completed${p.enabled?` / ${p.limit} allowed &middot; ${p.remaining} left`:''}</span>${p.bonus&&p.enabled?`<small>Includes ${p.bonus} extra questions for this adventure only.</small>`:''}</div>
 <form class="v308-limit-form"><fieldset><legend>Choose a stopping point</legend><label class="v308-check-label"><input name="enabled" type="checkbox" ${p.enabled?'checked':''}> End quiz play after a chosen number of questions</label><label for="v308-question-limit">Questions per adventure<input id="v308-question-limit" name="questions" type="number" inputmode="numeric" min="1" max="200" step="1" required value="${p.questions}" aria-describedby="v308-question-help"></label><div class="v308-presets" aria-label="Suggested question counts">${[5,10,15,20].map(n=>`<button type="button" class="btn ghost" data-play-control="preset" data-count="${n}" aria-label="Choose ${n} questions">${n}</button>`).join('')}</div><small id="v308-question-help">Suggested: 10. Choose 1 to 200. A question counts once when it is finished, right or wrong. Two tries count as one question.</small><button class="btn green" type="submit">${v3Icon('check')} Save play settings</button></fieldset></form>
 <div class="v308-quick-controls"><h3>Change this adventure</h3><p>Saving a limit does not reset the completed count. Closing the app, changing topics or returning Home does not restart the allowance.</p><div class="actions">${p.enabled?`<button class="btn blue" data-play-control="extend" data-count="5">+5 questions</button><button class="btn blue" data-play-control="extend" data-count="10">+10 questions</button><button class="btn ghost" data-play-control="unlimited">${v3Icon('retry')} Remove cap</button>`:''}<button class="btn ghost" data-play-control="restart">${v3Icon('retry')} Start a fresh adventure</button></div><p class="v308-policy-note">A fresh adventure resets this play count and discards any unfinished question, not learning history or discoveries. One-time extensions are not carried into the next adventure. Limits stay in place until a grown-up changes them; there is no automatic daily reset.</p></div>
 <button class="btn green v308-return" data-play-control="return">${v3Icon('arrow')} Return to child view</button><p class="v3-footnote">One shared explorer profile on this browser/device. This is an in-app routine, not an operating-system screen-time lock. Your settings and count are included in a full backup.</p></section>`;
}
async function changePlayControl(action,value){
 if(!parentUnlocked){setRoute('parent',{tab:'play'});return false;}
 if(playControlBusy||learningBusy)return false;playControlBusy=true;
 document.querySelectorAll('[data-play-control],.v308-limit-form button').forEach(b=>b.disabled=true);
 try{
  const now=new Date().toISOString();
  await transactState(s=>{
   if(!parentUnlocked)throw Error('Grown-up access has ended.');
   const current=AQPlayLimits.normalize(s.learning.playControl);let next;
   if(action==='configure')next=AQPlayLimits.configure(current,value,now);
   else if(action==='extend')next=AQPlayLimits.extend(current,value,now);
   else if(action==='unlimited')next=AQPlayLimits.disable(current,now);
   else if(action==='restart')next=AQPlayLimits.restart(current,uid('play'),now);
   else throw Error('Unknown play control.');
   s.learning.playControl=next;
   if(action==='restart'){s.learning.currentRound=null;s.learning.session={completed:0,concepts:[],guide:'boy'};}
  });
  if(action==='restart'){learningRound=null;learningSession=cloneJournal(appState.learning.session);}
  if(parentUnlocked&&['parent','parentArea'].includes(currentRoute))setRoute('parentArea',{tab:'play'});
  toast(action==='restart'?'New adventure ready.':action==='unlimited'?'Question cap removed.':action==='extend'?'Extra questions added for this adventure.':'Play settings saved.');
  return true;
 }catch(error){console.error(error);toast('Play settings were not saved. Your previous settings and progress are unchanged. Try again.');return false;}
 finally{playControlBusy=false;document.querySelectorAll('[data-play-control],.v308-limit-form button').forEach(b=>b.disabled=false);}
}
document.addEventListener('submit',async event=>{
 const form=event.target.closest('.v308-limit-form');if(!form)return;event.preventDefault();
 if(!parentUnlocked)return setRoute('parent',{tab:'play'});
 if(!form.reportValidity())return;const f=new FormData(form);
 await changePlayControl('configure',{enabled:f.get('enabled')==='on',questions:Number(f.get('questions'))});
});
document.addEventListener('click',async event=>{
 const b=event.target.closest('[data-play-control]');if(!b||b.disabled)return;event.preventDefault();
 if(!parentUnlocked)return setRoute('parent',{tab:'play'});
 const action=b.dataset.playControl;
 if(action==='preset'){const form=document.querySelector('.v308-limit-form');if(form){form.elements.questions.value=b.dataset.count;form.elements.enabled.checked=true;}return;}
 if(action==='return'){if(playLimitReached())return setRoute('learningFinish');if(learningRound&&!learningRound.final)return setRoute('learning');return startLearning();}
 if(action==='restart'){
  openV3Dialog(`<h2>Start a fresh adventure?</h2><p>Reset the question count and close any unfinished question. Keep discoveries, photos, favorites and learning history.</p><div class="actions"><button class="btn ghost" data-v3="close-dialog">Keep this adventure</button><button class="btn green" data-play-control="confirm-restart">${v3Icon('check')} Start fresh</button></div>`,'Start a new quiz adventure');return;
 }
 if(action==='confirm-restart'){if(await changePlayControl('restart'))closeV3Dialog();return;}
 if(action==='extend')return changePlayControl('extend',Number(b.dataset.count));
 if(action==='unlimited')return changePlayControl('unlimited');
});
