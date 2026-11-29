/* v3.07: local autosaved parent draft, edit existing cards, and adult relock.
 * A draft is not published content. It never enters the journal or the quiz.
 */
const DRAFT_FIELDS=['name','category','animalClass','familyGroup','size','explorerSkill','eats','livesIn','funFact','funFact2'];
let handmadeBuffer=null,draftTimer=null,draftRevision=0,draftSavedRevision=0;
let parentReturnRoute=null,parentIdleTimer=null;
const PARENT_IDLE_MS=2*60*1000;
function takeParentReturnRoute(){const r=parentReturnRoute;parentReturnRoute=null;return r;}
function draftKey(params={}){return params.id?'edit:'+params.id:params.mystery?'mystery:'+params.mystery:'new';}
function buildDraft(params={}){
 const key=draftKey(params),a=params.id?appState.customAnimals.find(a=>a.id===params.id):null;
 const prior=handmadeBuffer?.key===key?handmadeBuffer:appState.handmadeDraft?.key===key?appState.handmadeDraft:null;
 if(prior)return cloneJournal(prior);
 const fields={name:a?.name||'',category:a?.category||'Pets',animalClass:a?.animalClass||'',familyGroup:a?.familyGroup||'',size:a?.size||'Small',explorerSkill:a?.explorerSkill||'',eats:asList(a?.eats).join(', '),livesIn:asList(a?.livesIn).join(', '),funFact:a?.funFacts?.[0]||a?.funFact||'',funFact2:a?.funFacts?.[1]||''};
 return {key,editId:a?.id||null,mysteryId:params.mystery||null,fields,image:a?.image||a?.imageData||null,updatedAt:new Date().toISOString()};
}
function captureHandmadeForm(){
 const f=document.querySelector('form[data-submit="handmade"]');
 if(!f||!handmadeBuffer)return false;
 const fields={};for(const k of DRAFT_FIELDS)fields[k]=String(f.elements.namedItem(k)?.value||'');
 const next={...handmadeBuffer,fields,image:handmadeImageDraft||handmadeBuffer.image||null};
 if(JSON.stringify({...next,updatedAt:null})!==JSON.stringify({...handmadeBuffer,updatedAt:null})){next.updatedAt=new Date().toISOString();handmadeBuffer=next;draftRevision++;return true;}
 return false;
}
function draftStatus(message,error=false){const el=document.getElementById('draftStatus');if(el){el.textContent=message;el.classList.toggle('error',error);}}
async function flushHandmadeDraft(){
 clearTimeout(draftTimer);captureHandmadeForm();
 if(!handmadeBuffer||draftSavedRevision===draftRevision)return;
 const value=cloneJournal(handmadeBuffer),rev=draftRevision;
 try{await transactState(s=>{s.handmadeDraft=value;});draftSavedRevision=Math.max(draftSavedRevision,rev);draftStatus('Draft saved on this device.');}
 catch(error){draftStatus('Not saved. Keep this page open and try Save draft again.',true);throw error;}
}
function scheduleDraftSave(){clearTimeout(draftTimer);draftStatus('Saving draft...');draftTimer=setTimeout(()=>{flushHandmadeDraft().catch(e=>console.warn('Draft save failed',e));},350);}
async function receiveHandmadeImage(file){
 captureHandmadeForm();const key=handmadeBuffer?.key;if(!key)return;
 const image=await compressImage(file,900,0.78);
 if(handmadeBuffer?.key!==key){toast('This editor changed. Select the image again.');return;}
 handmadeImageDraft=image;handmadeBuffer.image=image;handmadeBuffer.updatedAt=new Date().toISOString();draftRevision++;
 await flushHandmadeDraft();const preview=document.getElementById('handmadePreview');if(preview)preview.innerHTML=`<img src="${E(image)}" alt="Handmade animal preview">`;
}
function renderHandmade(params={}){
 if(!parentUnlocked)return setRoute('parent',{tab:'handmade'});
 if(params.id&&!appState.customAnimals.some(a=>a.id===params.id))return setRoute('parentArea',{tab:'handmade'});
 const requested=draftKey(params),previous=handmadeBuffer||appState.handmadeDraft;
 if(previous&&previous.key!==requested&&(Object.values(previous.fields||{}).some(Boolean)||previous.image)){
  // Switching drafts is explicit; no hidden loss of the existing local draft.
  if(!confirm('Open a different editor? The current draft will be replaced when you edit. Cancel to keep working on it.')){
    params=previous.editId?{id:previous.editId}:previous.mysteryId?{mystery:previous.mysteryId}:{};routeParams=params;
  }
 }
 handmadeBuffer=buildDraft(params);handmadeImageDraft=handmadeBuffer.image||null;
 const d=handmadeBuffer,v=d.fields,m=d.mysteryId?appState.mysteries.find(x=>x.id===d.mysteryId):null;
 const input=(key,label,required=false)=>`<label>${label}<input name="${key}" maxlength="240" ${required?'required':''} value="${E(v[key]||'')}"></label>`;
 shell(`<section class="panel handmade-panel"><div class="section-head"><div><p class="eyebrow">Grown-up workshop</p><h1>${d.editId?'Edit animal card':'Create an animal card'}</h1><p>Drafts stay private. Nothing appears to your child until you publish.</p></div><button class="btn ghost" data-route="parentArea" data-tab="handmade">${v3Icon('back')} Back</button></div>${m?.photo?`<div class="mystery-preview"><img src="${E(m.photo)}" alt="Mystery photograph"><p>This discovery stays pending until the card is published.</p></div>`:''}<p id="draftStatus" class="v307-draft-status" role="status">${appState.handmadeDraft?.key===d.key?'Draft restored from this device.':'Edits will save automatically on this device.'}</p><form class="form-card" data-submit="handmade" data-mystery="${E(d.mysteryId||'')}" data-edit="${E(d.editId||'')}">
 ${input('name','Animal name',true)}<label>Collection<select name="category">${CATEGORIES.map(c=>`<option value="${c.id}" ${v.category===c.id?'selected':''}>${E(c.label)}</option>`).join('')}</select></label>
 ${input('animalClass','Animal group',true)}${input('familyGroup','Related group (optional)')}<label>Illustrated size<select name="size">${['Tiny','Small','Medium','Large','Huge'].map(x=>`<option ${v.size===x?'selected':''}>${x}</option>`).join('')}</select></label>${input('explorerSkill','Explorer skill',true)}${input('eats','Food examples, separated by commas',true)}${input('livesIn','Homes, separated by commas',true)}
 <label class="full">Fun fact 1<textarea name="funFact" maxlength="1000">${E(v.funFact||'')}</textarea></label><label class="full">Fun fact 2<textarea name="funFact2" maxlength="1000">${E(v.funFact2||'')}</textarea></label>
 <div class="ai-prompt-helper full"><p>Your draft stays here while you create artwork in another tool. Check any suggested facts before publishing.</p><button class="btn blue" type="button" data-action="copyAiPrompt">${v3Icon('copy')} Copy AI prompt</button></div>
 <label class="full">Cartoon image<input id="handmadeImageInput" type="file" accept="image/*"></label><div id="handmadePreview" class="handmade-preview">${handmadeImageDraft?`<img src="${E(handmadeImageDraft)}" alt="Handmade preview">`:'Add a cartoon before publishing.'}</div>
 <div class="actions full"><button type="button" class="btn ghost" data-parent-draft="save">${v3Icon('check')} Save draft</button><button type="button" class="btn ghost" data-parent-draft="preview">${v3Icon('eye')} Preview</button><button type="submit" class="btn green">${v3Icon('check')} ${d.editId?'Save changes':'Publish animal'}</button><button type="button" class="btn danger" data-parent-draft="discard">${v3Icon('trash')} Discard draft</button></div></form></section>`);
}
function handmadeListMarkup(){
 const d=handmadeBuffer||appState.handmadeDraft;
 const resume=d?`<button class="btn blue" data-route="handmade" ${d.editId?'data-id="'+E(d.editId)+'"':d.mysteryId?'data-mystery="'+E(d.mysteryId)+'"':''}>${v3Icon('retry')} Resume saved draft</button>`:'';
 return `<div class="actions"><button class="btn purple" data-route="handmade">Create an animal</button>${resume}</div><p>Handmade educational details are parent-provided and are not used for scored questions.</p><div class="v307-handmade-list">${appState.customAnimals.map(a=>`<article class="v307-handmade-item">${imgMarkup(a)}<div><strong>${E(a.name)}</strong><p>${a.published?'Published':'Unpublished'}</p></div><button class="btn" data-route="handmade" data-id="${E(a.id)}">${v3Icon('eye')} Edit card</button></article>`).join('')||'<p>No handmade animals yet.</p>'}</div>`;
}
async function submitHandmade(form,formData){
 if(!parentUnlocked)return setRoute('parent',{tab:'handmade'});
 if(window.aqResolveBusy)return;
 captureHandmadeForm();const d=handmadeBuffer?cloneJournal(handmadeBuffer):buildDraft(routeParams);
 const image=handmadeImageDraft||d.image;if(!image)return toast('Add a cartoon image before publishing.');
 const name=String(formData.get('name')||'').trim();if(!name)return toast('Add an animal name.');
 const fields=Object.fromEntries(DRAFT_FIELDS.map(k=>[k,String(formData.get(k)||'').trim()]));
 d.fields=fields;d.image=image;handmadeBuffer=d;draftRevision++;clearTimeout(draftTimer);
 const id=d.editId||uid('custom-'+slugify(name));const now=new Date().toISOString();
 window.aqResolveBusy=true;
 try{
  await transactState(s=>{
   const existing=d.editId?s.customAnimals.find(a=>a.id===d.editId):null;if(d.editId&&!existing)throw Error('Card no longer exists');
   const mystery=d.mysteryId?s.mysteries.find(m=>m.id===d.mysteryId):null;
   if(!d.editId&&d.mysteryId&&(!mystery||(mystery.status&&mystery.status!=='pending')))throw Error('Mystery already resolved');
   const animal={...(existing||{}),id,name,category:fields.category||'Other',image,size:fields.size||'Small',animalClass:fields.animalClass,familyGroup:fields.familyGroup,explorerSkill:fields.explorerSkill,eats:asList(fields.eats),livesIn:asList(fields.livesIn),funFact:fields.funFact,funFacts:[fields.funFact,fields.funFact2].filter(Boolean),isBaseline:false,isCustom:true,published:true,createdAt:existing?.createdAt||now,updatedAt:now};
   // Editing invalidates any future review marker rather than silently carrying approval.
   delete animal.traits;delete animal.learningReview;
   if(existing)s.customAnimals[s.customAnimals.findIndex(a=>a.id===id)]=animal;else{s.customAnimals.unshift(animal);s.readyReveals.unshift({id:uid('reveal'),animalId:id,mysteryId:mystery?.id||null,photo:mystery?.photo||null,createdAt:mystery?.createdAt||now,source:'custom'});}
   if(mystery&&!existing){mystery.status='ready_to_reveal';mystery.animalId=id;mystery.resolvedAt=now;}
   s.handmadeDraft=null;
  });
  handmadeBuffer=null;handmadeImageDraft=null;draftSavedRevision=++draftRevision;
  toast(d.editId?'Card updated. Discoveries and photographs kept.':'Animal ready for its surprise reveal.');setRoute('parentArea',{tab:d.mysteryId?'mysteries':'handmade'});
 }catch(error){console.error(error);draftStatus('Not published. Your draft and picture are still here. Try again.',true);toast('Not saved. Your old journal and pending mystery are unchanged.');}
 finally{window.aqResolveBusy=false;}
}
function beforeAppRoute(route,params){
 if(typeof privacyBeforeRoute==='function')privacyBeforeRoute(route,params);
 if(typeof endAnimalPeek==='function')endAnimalPeek();
 if(currentRoute==='handmade'&&handmadeBuffer&&!window.aqResolveBusy){captureHandmadeForm();flushHandmadeDraft().catch(e=>{console.warn(e);toast('Draft not saved to storage. Keep this app open to retry.');});}
 if(!isParentWorkflow(route,params)&&route!=='parent')parentReturnRoute=null;
 restartParentTimer();
}
function restartParentTimer(){clearTimeout(parentIdleTimer);if(parentUnlocked)parentIdleTimer=setTimeout(()=>relockParent('inactivity'),PARENT_IDLE_MS);}
function relockParent(reason){
 if(typeof privacyBeforeRelock==='function')privacyBeforeRelock();
 if(!parentUnlocked)return;
 const where={route:currentRoute,params:{...routeParams}};
 if(currentRoute==='handmade'){captureHandmadeForm();flushHandmadeDraft().catch(e=>console.warn('Draft save failed during relock',e));}
 parentUnlocked=false;parentChallenge=null;clearTimeout(parentIdleTimer);closeV3Dialog();
 if(isParentWorkflow(where.route,where.params)){parentReturnRoute=where;setRoute('parent',{tab:where.params.tab||'handmade'});}
}
document.addEventListener('input',e=>{if(e.target.closest('form[data-submit="handmade"]')&&e.target.type!=='file'){captureHandmadeForm();scheduleDraftSave();}restartParentTimer();});
document.addEventListener('change',e=>{if(e.target.closest('form[data-submit="handmade"]')&&e.target.type!=='file'){captureHandmadeForm();scheduleDraftSave();}});
for(const event of ['pointerdown','keydown'])document.addEventListener(event,restartParentTimer,{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')relockParent('background');});
window.addEventListener('pagehide',()=>relockParent('pagehide'));
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-parent-draft]');if(!b)return;e.preventDefault();if(!parentUnlocked)return setRoute('parent',{tab:'handmade'});
 try{
  if(b.dataset.parentDraft==='save'){captureHandmadeForm();await flushHandmadeDraft();toast('Draft saved on this device.');}
  if(b.dataset.parentDraft==='preview'){captureHandmadeForm();const d=handmadeBuffer;openV3Dialog(`<h2>${E(d.fields.name||'Your new animal')}</h2>${d.image?`<img class="v307-preview-art" src="${E(d.image)}" alt="Draft cartoon">`:'<p>Add a cartoon to preview the artwork.</p>'}<p>${E(d.fields.funFact||'')}</p><p>${E(d.fields.funFact2||'')}</p><p>Preview only. Not published.</p>`,'Private draft preview');}
  if(b.dataset.parentDraft==='discard'&&confirm('Discard this unfinished draft? Published cards and discoveries are kept.')){clearTimeout(draftTimer);await transactState(s=>{s.handmadeDraft=null;});handmadeBuffer=null;handmadeImageDraft=null;draftSavedRevision=++draftRevision;setRoute('parentArea',{tab:'handmade'});}
 }catch(error){console.error(error);draftStatus('Not saved. Keep the app open and try again.',true);}
});

function clearHandmadeEditorBuffer(){clearTimeout(draftTimer);handmadeBuffer=null;handmadeImageDraft=null;draftSavedRevision=++draftRevision;}
