/* v3.04: choose a replacement only when both an old and a new photo exist.
   Nothing is mutated until commit; one successful save records one encounter. */
let photoDecision=null;
let pendingPhotoCapturedAt=null;
async function unlockAnimal(animalId,photo=pendingPhoto,source='photo',options={}) {
 if(window.aqUnlockBusy||photoDecision)return;
 if(!getAnimal(animalId))return;
 if(source==='photo'&&!photo)return toast('Take or choose a photo first.');
 const existing=appState.discoveries[animalId];
 const request={id:uid('photo-choice'),animalId,newPhoto:photo,source,revealId:options.revealId||null,mysteryId:options.mysteryId||null,photoAt:options.photoAt||pendingPhotoCapturedAt||new Date().toISOString(),returnRoute:currentRoute,returnParams:{...routeParams},selected:null};
 if(existing?.latestPhoto&&photo){photoDecision=request;setRoute('photoChoice');return;}
 // First photo, photo-less previous discovery, and manual unlocks save immediately.
 return commitDiscoveryPhoto(request,'new');
}
async function commitDiscoveryPhoto(request,choice) {
 if(window.aqUnlockBusy)return;
 if(!request||!getAnimal(request.animalId))return;
 window.aqUnlockBusy=true;
 const id=request.animalId, existing=appState.discoveries[id];
 const oldDiscovery=existing?JSON.parse(JSON.stringify(existing)):null;
 const oldReveals=[...appState.readyReveals],oldMysteries=JSON.parse(JSON.stringify(appState.mysteries));
 const now=new Date().toISOString();
 const keep=choice==='current'||!request.newPhoto;
 try{
  appState.discoveries[id]={...(existing||{}),animalId:id,timesFound:(existing?.timesFound||0)+1,firstDiscoveredAt:existing?.firstDiscoveredAt||now,lastDiscoveredAt:now,latestPhoto:keep?(existing?.latestPhoto||null):request.newPhoto,photoCapturedAt:keep?(existing?.photoCapturedAt||existing?.lastDiscoveredAt||existing?.firstDiscoveredAt||null):request.photoAt,source:request.source};
  if(request.revealId){
   appState.readyReveals=appState.readyReveals.filter(r=>r.id!==request.revealId);
   for(const m of appState.mysteries){if(m.status==='ready_to_reveal'&&(request.mysteryId?m.id===request.mysteryId:m.animalId===id&&m.photo===request.newPhoto))m.status='revealed';}
  }
  await saveState();
  photoDecision=null;pendingPhoto=null;pendingPhotoCapturedAt=null;
  setRoute('unlock',{id,already:Boolean(existing)});
 }catch(error){
  if(oldDiscovery)appState.discoveries[id]=oldDiscovery;else delete appState.discoveries[id];
  appState.readyReveals=oldReveals;appState.mysteries=oldMysteries;
  console.error(error);toast('Photo was not saved. Your previous photo and discovery are unchanged. Try again.');
  if(photoDecision)renderPhotoChoice();
 }finally{window.aqUnlockBusy=false;}
}
function renderPhotoChoice(){
 const q=photoDecision;if(!q)return setRoute('discover');
 const a=getAnimal(q.animalId),old=appState.discoveries[q.animalId];
 if(!a)return setRoute('journal');
 shell(`<section class="v304-photo-choose"><div class="v3-detail-top"><button class="v3-circle" data-photo-action="cancel" aria-label="Back without saving">${v3Icon('back')}</button><span>${E(a.name)}</span><span class="v3-circle" aria-hidden="true">${v3Icon('camera')}</span></div><h1>Which photo stays in your journal?</h1><p>Choose one. Your new encounter is recorded either way.</p><div class="v304-photo-options">${[['current',old.latestPhoto,'Current','./assets/nav/nav-journal.webp'],['new',q.newPhoto,'New','./assets/nav/nav-camera.webp']].map(([key,image,label,icon])=>`<article class="v304-photo-option ${q.selected===key?'chosen':''}"><button class="v304-photo-select" data-photo-action="select" data-value="${key}" aria-pressed="${q.selected===key}" aria-label="Keep ${label.toLowerCase()} photograph"><span class="v304-photo-option-label"><img src="${icon}" alt=""><strong>${label}</strong></span><img class="v304-choice-photo" src="${E(image)}" alt="${label} ${E(a.name)} photograph"><span class="v304-photo-tick">${q.selected===key?v3Icon('check'):''}</span></button><button class="v3-text-button" data-photo-action="zoom" data-value="${key}" aria-label="Enlarge ${label.toLowerCase()} photograph">${v3Icon('eye')} Look closer</button></article>`).join('')}</div><button class="v3-check-button" data-photo-action="save" ${q.selected?'':'disabled'} aria-label="Save chosen photo and record encounter">${v3Icon('check')}<span>Keep this photo</span></button></section>`);
}
async function openReveal(revealId){
 const reveal=appState.readyReveals.find(r=>r.id===revealId);
 if(!reveal)return setRoute('home');
 return unlockAnimal(reveal.animalId,reveal.photo,reveal.source||'reveal',{revealId,mysteryId:reveal.mysteryId,photoAt:reveal.createdAt});
}
document.addEventListener('click',async event=>{
 const b=event.target.closest('[data-photo-action]');if(!b||b.disabled||window.aqUnlockBusy)return;event.preventDefault();
 const q=photoDecision;if(!q)return;
 if(b.dataset.photoAction==='select'){q.selected=b.dataset.value;return renderPhotoChoice();}
 if(b.dataset.photoAction==='zoom'){
  const image=b.dataset.value==='current'?appState.discoveries[q.animalId]?.latestPhoto:q.newPhoto;
  return openV3Dialog(`<img class="v304-full-photo" src="${E(image)}" alt="Discovery photo preview">`,'Photo preview');
 }
 if(b.dataset.photoAction==='cancel'){photoDecision=null;return setRoute(q.returnRoute,q.returnParams);}
 if(b.dataset.photoAction==='save'&&q.selected)return await commitDiscoveryPhoto(q,q.selected);
});
