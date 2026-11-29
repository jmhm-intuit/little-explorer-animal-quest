/* v4.01 web preparation. No network submission; reports and PIN credentials use
 * separate local KV records and never enter journal exports or quiz state.
 * The PIN is a casual access safeguard, not encryption or parental identity proof.
 */
const PRIVACY_KEYS=Object.freeze({pin:'aqParentAccess-v1',report:'aqSupportDraft-v1',epoch:'aqPrivacyEpoch-v1'});
let parentPINRecord=null,privacyReady=false,privacyReadError=false,privacyBusy=false;
let supportDraft=AQSupport.normalize(),supportTimer=null,supportWriteTail=Promise.resolve();
let supportRevision=0,supportSavedRevision=0,supportPreview=null;
let pendingPIN=null,pinTask=null,privacyGeneration='legacy',privacyStoreGuardInstalled=false;
let privacyChannel=null,privacyRevoked=false,privacyAuthSerial=0;

async function readPrivacyKey(key){
 if(!db){const text=localStorage.getItem(key);return text?JSON.parse(text):null;}
 return new Promise((resolve,reject)=>{const tx=db.transaction(STORE_NAME);const r=tx.objectStore(STORE_NAME).get(key);r.onsuccess=()=>resolve(r.result?r.result.value:null);r.onerror=()=>reject(r.error||Error('Local privacy settings could not be read.'));});
}
function installPrivacyStoreGuard(){
 if(privacyStoreGuardInstalled)return;privacyStoreGuardInstalled=true;
 const prior=dbSet;
 dbSet=async function(key,value){
  if(privacyRevoked||journalFrozen)throw Error('This window must reload before saving.');
  if(!db){
   let epoch;try{epoch=JSON.parse(localStorage.getItem(PRIVACY_KEYS.epoch)||'null')||'legacy';}catch(e){throw Error('Local storage is unavailable.');}
   if(epoch!==privacyGeneration){invalidatePrivateWindow();throw Error('The journal was erased in another window.');}
   return prior(key,value);
  }
  return new Promise((resolve,reject)=>{const tx=db.transaction(STORE_NAME,'readwrite'),store=tx.objectStore(STORE_NAME);let mismatch=false;
   tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error||Error('Could not save.'));tx.onabort=()=>{if(mismatch)invalidatePrivateWindow();reject(tx.error||Error('The local journal changed; reload before saving.'));};
   const req=store.get(PRIVACY_KEYS.epoch);req.onsuccess=()=>{if((req.result?.value||'legacy')!==privacyGeneration){mismatch=true;tx.abort();}else store.put({key,value});};
  });
 };
}
async function initializePrivacyControls(){
 try{
  privacyGeneration=await readPrivacyKey(PRIVACY_KEYS.epoch)||'legacy';
  const pin=await readPrivacyKey(PRIVACY_KEYS.pin);
  if(pin&&!AQParentSecurity.validRecord(pin))throw Error('Invalid parent PIN record.');
  parentPINRecord=pin;supportDraft=AQSupport.normalize(await readPrivacyKey(PRIVACY_KEYS.report)||{});
  supportRevision=supportSavedRevision=0;privacyReadError=false;privacyReady=true;
  installPrivacyStoreGuard();
  if(!privacyChannel&&typeof BroadcastChannel==='function'){privacyChannel=new BroadcastChannel('little-explorer-private-data');privacyChannel.onmessage=event=>{if(event.data?.type==='erased'&&event.data.generation!==privacyGeneration)invalidatePrivateWindow();if(event.data?.type==='parent-access-changed'){relockParent('access changed');privacyReady=false;readPrivacyKey(PRIVACY_KEYS.pin).then(pin=>{if(pin&&!AQParentSecurity.validRecord(pin))throw Error('Invalid access record');parentPINRecord=pin;privacyReady=true;if(currentRoute==='parent')renderParentGate();}).catch(()=>{privacyReadError=true;renderParentGate();});}};}
 }catch(error){privacyReadError=true;privacyReady=false;console.warn('Privacy settings unavailable; adult tools remain locked.');}
}
function privacyNotice(message,error=false){const e=document.querySelector('dialog #v401-message')||document.getElementById('v401-message')||document.getElementById('parentPrivacyMessage');if(e){e.textContent=message;e.className='v401-status '+(error?'v401-error':'');}else toast(message);}
function publisher(){return window.AQ_PUBLISHER||{};}
function privacySummary(){return '<p>The journal stays in this browser on this device. The app does not automatically upload journal photos or learning history. A grown-up can explicitly export a backup or review a report before sharing it.</p>';}
function renderPrivacyInformation(){
 shell(`<section class="v401-panel"><div class="section-head"><div><p class="eyebrow">Readable without a parent PIN</p><h1>Privacy &amp; data</h1></div><button class="btn ghost" data-route="home">${v3Icon('back')} Home</button></div>${(window.AQ_PRIVACY_HTML||'<p>Privacy notice could not load.</p>').replace('<h1>Privacy policy &amp; data</h1>','<h2>Privacy notice</h2>')}<button class="btn ghost" data-route="parent" data-tab="privacy">${v3Icon('lock')} Manage local data</button></section>`);
}
function privacyStorageMarkup(){
 const counts={photos:Object.values(appState.discoveries).filter(d=>d.latestPhoto).length,custom:appState.customAnimals.length,drafts:(appState.handmadeDraft?1:0)+(AQSupport.hasContent(supportDraft)?1:0)};
 return `<section class="v401-panel"><h2>Your journal, on this device</h2>${privacySummary()}<div class="v401-summary"><span>${Object.keys(appState.discoveries).length} discoveries</span><span>${counts.photos} discovery photos</span><span>${counts.custom} handmade cards</span><span>${counts.drafts} saved drafts</span></div><p>Numbers above do not count every private image, such as avatars or mystery photos. The complete erase below removes all of them.</p><div class="actions"><button class="btn ghost" data-route="privacy">Privacy notice</button><button class="btn ghost" data-route="parentArea" data-tab="security">Parent PIN</button></div>${fullBackupControls()}<p class="helper">PIN credentials and feedback drafts are not included in journal backups. Recovery requires your separately saved recovery key. Backups are unencrypted files; store them privately. The browser or operating system may store or transfer data according to its own settings.</p><section class="danger-zone"><h3>Delete all app data on this browser</h3><p>Deletes the entire local journal: profile and avatar, photos, discoveries, handmade cards and drafts, mysteries, learning history, favorites, play limits, saved report draft, parent PIN and internal migration snapshots.</p><p>It cannot delete exported backups, email drafts, sent reports, photos in your device library, or another browser/device. Public animal artwork stays installed for offline use.</p><button class="btn danger" data-private-action="request-erase">${v3Icon('trash')} Delete all app data</button></section><div id="parentPrivacyMessage" role="status" aria-live="polite"></div></section>`;
}
function parentSecurityMarkup(){
 if(privacyReadError)return '<section class="v401-status v401-error">Parent settings could not be read. Reload from the normal secure app address. Do not clear site data to fix this.</section>';
 return `<section class="v401-panel"><div class="v401-intro">${v3Icon('lock')}<div><h2>${parentPINRecord?'Your parent PIN is set':'Set up a parent PIN'}</h2><p>${parentPINRecord?'Six digits protect parent tools on this browser.':'A grown-up should set this up before handing the app to a child.'}</p></div></div><div class="v401-status">A PIN is required for external reports, backups, restores and destructive tools. It is a local access safeguard, not encryption or identity verification.</div><p>No account, date of birth or email is needed. Keep your PIN and recovery key somewhere private. The recovery key is not included in journal backups.</p><div class="actions"><button class="btn green" data-private-action="setup-pin">${v3Icon('lock')} ${parentPINRecord?'Change PIN':'Create six-digit PIN'}</button><button class="btn ghost" data-private-action="lock-parent">Lock parent area</button></div><details><summary>Forgotten PIN and recovery</summary><p>Use the recovery key shown when you set the PIN to choose a new one. There is no email reset and no math bypass once a PIN exists. Without the PIN and recovery key, parent access cannot be recovered through this app. Protect a journal backup before losing both. Clearing browser storage would erase your journal, so it is not a safe recovery shortcut.</p></details><div id="parentPrivacyMessage" role="status" aria-live="polite"></div></section>`;
}
function privacyParentGate(){
 if(!privacyReady||privacyReadError){shell('<section class="panel v401-panel"><h1>Parent controls are locked</h1><p>Local parent settings could not be read. Open the app from its normal secure website and reload. Do not clear storage; that could erase your discoveries.</p><button class="btn ghost" data-route="home">Back home</button><button class="btn ghost" data-route="privacy">Privacy &amp; data</button></section>');return true;}
 if(!parentPINRecord)return false;
 if(parentUnlocked){renderParentArea(routeParams.tab||'overview');return true;}
 shell(`<section class="panel v401-panel"><p class="eyebrow">Grown-ups only</p><h1>Enter your parent PIN</h1><p>Your journal is still on this device. Nothing is sent by opening the parent area.</p><form class="v401-pin" data-private-form="unlock"><label>Six-digit PIN<input name="pin" type="password" inputmode="numeric" pattern="[0-9]{6}" minlength="6" maxlength="6" autocomplete="off" required></label><div id="v401-message" role="status" aria-live="polite"></div><div class="actions"><button class="btn green" type="submit">${v3Icon('lock')} Continue</button><button class="btn ghost" type="button" data-route="home">Back home</button></div><button type="button" class="v3-text-button" data-private-action="recover-pin">Use recovery key</button></form></section>`);return true;
}
function hasSensitiveAccess(){
 if(!parentUnlocked){setRoute('parent',{tab:'security'});return false;}
 if(!parentPINRecord){setRoute('parentArea',{tab:'security'});toast('Set your parent PIN before using this tool.');return false;}
 if(privacyRevoked||privacyReadError)return false;
 return true;
}
async function verifyParentSecret(secret,recovery=false){
 const serial=privacyAuthSerial;
 const current=await readPrivacyKey(PRIVACY_KEYS.pin);
 if(!AQParentSecurity.validRecord(current))throw Error('Parent access is not configured.');
 parentPINRecord=current;
 if(Number(current.blockedUntil)>Date.now())throw Error('Too many attempts. Wait a minute before trying again.');
 const ok=await AQParentSecurity.verify(current,secret,recovery);
 const next=AQParentSecurity.nextAttempt(current,ok);await dbSet(PRIVACY_KEYS.pin,next);parentPINRecord=next;
 if(serial!==privacyAuthSerial)throw Error('Parent access was interrupted. Try again.');
 if(!ok)throw Error('That did not match. Your journal has not changed.');
 return true;
}
function openPINSetup(recovery=false){
 if(!recovery&&!parentUnlocked)return setRoute('parent',{tab:'security'});
 pendingPIN=null;pinTask=recovery?'recovery':parentPINRecord?'change':'setup';
 openV3Dialog(`<section class="v401-panel"><h2>${recovery?'Recover parent access':parentPINRecord?'Change your parent PIN':'Create your parent PIN'}</h2><p>Choose six digits. This protects adult tools on this browser, not the whole device.</p><form class="v401-pin" data-private-form="pin-prepare">${parentPINRecord?`<label>${recovery?'Recovery key':'Current PIN'}<input name="current" type="password" ${recovery?'maxlength="50"':'inputmode="numeric" maxlength="6" pattern="[0-9]{6}"'} autocomplete="off" required></label>`:''}<label>New six-digit PIN<input name="pin" type="password" inputmode="numeric" pattern="[0-9]{6}" minlength="6" maxlength="6" autocomplete="new-password" required></label><label>Repeat new PIN<input name="repeat" type="password" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="new-password" required></label><div id="v401-message" role="status" aria-live="polite"></div><button class="btn green" type="submit">Continue to recovery key</button><button class="btn ghost" type="button" data-v3="close-dialog">Cancel</button></form></section>`,'Parent PIN setup');
}
function showRecoveryAcknowledgement(){
 openV3Dialog(`<section class="v401-panel v401-recovery"><h2>Keep this recovery key private</h2><p>This is the only in-app recovery route if you forget your PIN. Write it down or save it securely, outside the child's reach.</p><div class="v401-key" id="recoveryKey">${E(pendingPIN.recovery)}</div><p>It is shown only now. The app stores salted hashes, not the PIN or recovery key itself. Journal backups do not contain them.</p><form class="v401-pin" data-private-form="pin-save"><label class="check"><input name="saved" type="checkbox" required> I saved the recovery key somewhere private.</label><div id="v401-message" role="status" aria-live="polite"></div><button class="btn green" type="submit">Save parent PIN</button><button class="btn ghost" type="button" data-private-action="cancel-pin">Cancel without changing PIN</button></form></section>`,'Save your recovery key');
}
function reportContext(){return {version:APP_VERSION,buildId:window.APP_BUILD.buildId,contentRevision:window.LEARNING_CONTENT?.revision||window.LEARNING_CONTENT?.contentRevision||'v3.07-attributes-1',animalName:animals.find(a=>a.id===supportDraft.animalId)?.name||''};}
function captureSupportForm(){
 const form=document.getElementById('supportForm');if(!form)return;
 const raw=Object.fromEntries(new FormData(form));raw.type=supportDraft.type;raw.includeTechnical=form.elements.includeTechnical?.checked===true;
 const next=AQSupport.normalize(raw);if(JSON.stringify(next)!==JSON.stringify(supportDraft)){supportDraft=next;supportRevision++;supportPreview=null;}
}
function supportSaveStatus(message,error=false){const e=document.getElementById('supportSaveStatus');if(e){e.textContent=message;e.className='v401-saved'+(error?' v401-error':'');}}
async function persistSupportDraft(){
 clearTimeout(supportTimer);captureSupportForm();if(supportSavedRevision===supportRevision)return;
 const draft=AQSupport.normalize(supportDraft),revision=supportRevision;
 const task=supportWriteTail.catch(()=>{}).then(()=>dbSet(PRIVACY_KEYS.report,draft));supportWriteTail=task.catch(()=>{});
 try{await task;supportSavedRevision=Math.max(supportSavedRevision,revision);supportSaveStatus('Draft saved only on this device.');}catch(e){supportSaveStatus('Draft could not be saved. Keep this page open and try again.',true);throw e;}
}
function supportFormMarkup(){
 const d=supportDraft;const field=(name,label,optional=true)=>`<label class="full">${label}${optional?' (optional)':''}<textarea name="${name}" maxlength="${AQSupport.LIMITS[name]}" ${optional?'':'required'}>${E(d[name])}</textarea></label>`;
 const ready=AQSupport.emailReady(publisher());
 return `<section class="v401-panel"><div class="v401-intro">${v3Icon('message')}<div><p class="eyebrow">Feedback &amp; help</p><h2>Help the next adventure</h2><p>Write a report locally. Review every word before choosing to share it.</p></div></div><div class="v401-types" role="group" aria-label="Report type">${Object.entries(AQSupport.TYPES).map(([key,title],i)=>`<button type="button" data-report-type="${key}" aria-pressed="${d.type===key}">${v3Icon(['retry','heart','eye'][i])}<span>${title}</span></button>`).join('')}</div><div class="v401-status">Please leave out children's names, locations and private photos. Nothing is automatically attached or sent.</div>${!ready?'<div class="v401-status v401-warning">Email delivery is not enabled yet. You can still preview, copy or save a report. Nothing is sent automatically.</div>':''}<form id="supportForm" class="v401-form" data-private-form="report-preview"><label>Where did it happen?<select name="area">${AQSupport.AREAS.map(x=>`<option ${d.area===x?'selected':''}>${E(x)}</option>`).join('')}</select></label><label>How often?<select name="repeats">${[['unknown','Not sure'],['once','Once'],['sometimes','Sometimes'],['always','Every time']].map(([v,l])=>`<option value="${v}" ${d.repeats===v?'selected':''}>${l}</option>`).join('')}</select></label>${d.type==='fact'?`<label class="full">Catalog animal (optional)<select name="animalId"><option value="">Not selected / other</option>${animals.map(a=>`<option value="${E(a.id)}" ${d.animalId===a.id?'selected':''}>${E(a.name)}</option>`).join('')}</select></label>${field('statement','Which fact or answer seems wrong?')}${field('reference','Suggested correction or source')}`:''}${field('summary',d.type==='suggestion'?'Your improvement idea':'What happened?',false)}<details class="full v401-more"><summary>More detail (optional)</summary><div class="v401-form">${field('expected','What should have happened?')}${d.type==='bug'?field('steps','Steps to reproduce it'):''}${field('experienceChild','How was the experience for your child? Please do not include their name.')}${field('experienceParent','How was the experience for you as a parent?')}<label class="full">Device / operating system (optional, entered by you)<input name="device" maxlength="120" value="${E(d.device)}" placeholder="For example: Pixel phone, Android version"></label><label class="full check"><input name="includeTechnical" type="checkbox" ${d.includeTechnical?'checked':''}> Include app version, build, content revision and the screen selected above. No device ID, automatic browser fingerprint or journal history.</label><label class="full">Recognized error code (optional, included only with technical details)<select name="errorCode">${AQSupport.ERRORS.map(code=>`<option value="${code}" ${d.errorCode===code?'selected':''}>${code||'None'}</option>`).join('')}</select></label></div></details><p id="supportSaveStatus" class="full v401-saved" role="status">${AQSupport.hasContent(d)?'Local draft restored. Nothing has been sent.':'Your draft saves locally as you type.'}</p><div class="actions full"><button class="btn green" type="submit">${v3Icon('eye')} Preview report</button><button class="btn ghost" type="button" data-private-action="save-report">Save draft</button><button class="btn ghost" type="button" data-private-action="discard-report">${v3Icon('trash')} Discard draft</button></div></form><details><summary>What leaves the app?</summary><p>Nothing from this form is uploaded automatically. Copying uses your clipboard; downloading saves a text file. When configured, email opens a draft in another application and your account can be visible to the recipient. A clipboard, download or email may be synced by services outside this app.</p><p>No screenshots, avatars, discovery photos, backups or learning history are added. Review your own free-text comments for private information too.</p></details><button class="v401-privacy-link" data-route="privacy">Read Privacy &amp; data</button></section>`;
}
async function showSupportPreview(){
 if(!hasSensitiveAccess())return;
 captureSupportForm();if(!supportDraft.summary)return privacyNotice('Describe what happened or your suggestion first.',true);
 await persistSupportDraft();supportPreview=AQSupport.compile(supportDraft,reportContext());
 const ready=AQSupport.emailReady(publisher());
 openV3Dialog(`<section class="v401-panel"><p class="eyebrow">Nothing has been sent</p><h2>Review your report</h2><p>This is the complete text. No attachments or hidden journal data will be added.</p><textarea id="reportPreviewText" class="v401-preview" readonly aria-label="Complete report text">${E(supportPreview.subject+'\n\n'+supportPreview.body)}</textarea><form class="v401-pin" data-private-form="share-ack"><label class="check"><input id="supportReviewed" name="reviewed" type="checkbox"> I reviewed this text and removed private child details.</label></form><div class="actions"><button class="btn blue" data-private-action="copy-report">${v3Icon('copy')} Copy report</button><button class="btn ghost" data-private-action="download-report">${v3Icon('download')} Save text file</button><button class="btn green" data-private-action="email-report" ${ready?'':'disabled'}>Open email draft</button><button class="btn ghost" data-v3="close-dialog">Back to edit</button></div><p>${ready?'The recipient is '+E(publisher().supportEmail)+'. Sending reveals the email account you use. You choose Send in your email app.':'Email is disabled until the owner provides and verifies a dedicated support address and completes the privacy details.'}</p><div id="v401-message" role="status" aria-live="polite"></div></section>`,'Preview support report');
}
function reportApproved(){if(!hasSensitiveAccess()||!supportPreview)return false;if(!document.getElementById('supportReviewed')?.checked){privacyNotice('Review the report and check the confirmation first.',true);return false;}return true;}
async function copySupportReport(){
 if(!reportApproved())return;const text=supportPreview.subject+'\n\n'+supportPreview.body;
 try{if(!navigator.clipboard?.writeText)throw Error('No clipboard');await navigator.clipboard.writeText(text);privacyNotice('Report copied. Paste it only where you choose. Nothing was sent.');}
 catch(e){const area=document.getElementById('reportPreviewText');area.focus();area.select();privacyNotice('Automatic copy is unavailable. The report is selected; use your device Copy action. Nothing was sent.');}
}
function downloadSupportReport(){
 if(!reportApproved())return;const url=URL.createObjectURL(new Blob([supportPreview.subject+'\n\n'+supportPreview.body],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='little-explorer-report.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);privacyNotice('Text download requested. Keep it private. Nothing was sent.');
}
function emailSupportReport(){
 if(!reportApproved())return;const url=AQSupport.mailto(supportPreview,publisher());
 // Start the external handoff only from the parent's click. Do not claim delivery.
 window.location.href=url;
 relockParent('email');toast('Email draft requested. Review it and choose Send in your email app. If nothing opens, return and copy the report.');
}
function privacyBeforeRoute(route,params){
 if(currentRoute==='parentArea'&&routeParams.tab==='feedback'){captureSupportForm();persistSupportDraft().catch(()=>toast('Report draft not saved. Keep this app open to retry.'));}
 if(!isParentWorkflow(route,params)&&route!=='parent'){pendingPIN=null;supportPreview=null;privacyAuthSerial++;}
}
function privacyBeforeRelock(){
 privacyAuthSerial++;pendingPIN=null;supportPreview=null;closeV3Dialog();
 if(currentRoute==='parentArea'&&routeParams.tab==='feedback'){captureSupportForm();persistSupportDraft().catch(()=>console.warn('Report draft not saved during interruption.'));}
}
function invalidatePrivateWindow(){
 if(privacyRevoked)return;privacyRevoked=true;journalFrozen=true;journalEpoch++;
 clearTimeout(supportTimer);clearTimeout(draftTimer);clearTimeout(parentIdleTimer);
 supportDraft=AQSupport.normalize();supportPreview=null;pendingPIN=null;parentPINRecord=null;parentUnlocked=false;
 handmadeBuffer=null;handmadeImageDraft=null;pendingPhoto=null;quizDraft=null;learningRound=null;photoDecision=null;
 appState=normalizeLoadedState({});committedJournal=cloneJournal(appState);closeV3Dialog();
 app.innerHTML='<main class="panel v401-panel"><h1>This journal changed in another window</h1><p>Saving is paused so old data cannot replace a cleared journal. Close other Animal Quest windows, then reload this one.</p><button class="btn green" onclick="location.reload()">Reload safely</button></main>';
}
function openEraseConfirmation(){
 if(!hasSensitiveAccess())return;
 openV3Dialog(`<section class="v401-panel"><h2>Erase this browser's entire journal?</h2><p>This is permanent. Export a private full backup first to keep a copy. Close every other Animal Quest tab and app window before continuing, especially windows running an older release.</p><p>Profile, photos, discoveries, learning, handmade artwork, both drafts, PIN and migration snapshots will be removed. Exported files, library photos and external messages cannot be removed here.</p><form class="v401-pin v401-erase-confirm" data-private-form="erase"><label>Parent PIN<input type="password" name="pin" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="off" required></label><label>Type DELETE to confirm<input name="confirm" autocomplete="off" pattern="DELETE" required></label><label class="check"><input type="checkbox" name="ack" required> I closed other Animal Quest windows and understand that exported or sent copies are separate.</label><div id="v401-message" role="status" aria-live="polite"></div><button class="btn danger" type="submit">${v3Icon('trash')} Delete all local app data</button><button class="btn ghost" type="button" data-v3="close-dialog">Keep my journal</button></form></section>`,'Confirm complete local erasure');
}
const ownedLocalKey=key=>key==='animalQuestState'||key.startsWith('animalQuestState-')||Object.values(PRIVACY_KEYS).includes(key);
async function eraseAppData(){
 if(!parentUnlocked||!parentPINRecord)throw Error('Parent access is required.');
 // Drain confirmed queued work first, then freeze all new mutations.
 await persistSupportDraft();if(typeof flushHandmadeDraft==='function')await flushHandmadeDraft();await supportWriteTail;await stateWriteTail;
 journalFrozen=true;journalEpoch++;clearTimeout(supportTimer);clearTimeout(draftTimer);clearTimeout(parentIdleTimer);
 const generation=crypto.randomUUID?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16)).join('-');
 let primaryCleared=false;
 try{
  if(db){await new Promise((resolve,reject)=>{const tx=db.transaction(STORE_NAME,'readwrite'),store=tx.objectStore(STORE_NAME);tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('Erasure was interrupted.'));tx.onerror=()=>reject(tx.error||Error('Erasure failed.'));store.clear();store.put({key:PRIVACY_KEYS.epoch,value:generation});});primaryCleared=true;}
  // Remove the fallback copy even if the current active store is IndexedDB.
  const keys=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&ownedLocalKey(k))keys.push(k);}for(const key of keys){localStorage.removeItem(key);primaryCleared=true;}
  localStorage.setItem(PRIVACY_KEYS.epoch,JSON.stringify(generation));primaryCleared=true;
  try{sessionStorage.removeItem('file-help-seen');}catch(_){}
  privacyChannel?.postMessage({type:'erased',generation});
 }catch(error){
  if(!primaryCleared){journalFrozen=false;throw Error('The journal was not erased. Storage refused the operation; try again.');}
  // Never claim complete erasure or let stale in-memory state write itself back.
  invalidatePrivateWindow();app.innerHTML='<main class="panel v401-panel"><h1>Erasure needs another check</h1><p>The main journal was cleared, but a browser-storage cleanup failed. This window cannot save old data. Close other app windows, reload, and inspect local browser storage before treating erasure as complete.</p><button class="btn ghost" onclick="location.reload()">Reload</button></main>';throw Error('Partial cleanup; see the on-screen instructions.');
 }
 privacyGeneration=generation;privacyRevoked=false;privacyAuthSerial++;privacyBusy=false;
 appState=normalizeLoadedState({});establishCommittedJournal(appState);learningRound=null;learningSession=cloneJournal(appState.learning.session);quizDraft=null;pendingPhoto=null;pendingPhotoCapturedAt=null;photoDecision=null;handmadeImageDraft=null;clearHandmadeEditorBuffer();parentReturnRoute=null;parentChallenge=null;deleteChallenge=null;
 supportDraft=AQSupport.normalize();supportRevision=supportSavedRevision=0;supportPreview=null;pendingPIN=null;parentPINRecord=null;parentUnlocked=false;journalFrozen=false;
 closeV3Dialog();setRoute('home');toast('All local journal data and parent settings were erased. Exported and sent copies are separate.');
}
window.addEventListener('storage',e=>{if(e.key===PRIVACY_KEYS.epoch){try{if(JSON.parse(e.newValue||'null')!==privacyGeneration)invalidatePrivateWindow();}catch(_){invalidatePrivateWindow();}}});

// Existing sensitive entry points keep their familiar UI but cannot bypass the PIN requirement.
const privacyBackup=exportFullBackup;exportFullBackup=async function(){if(!hasSensitiveAccess())return;return privacyBackup();};
for(const name of ['deletePhotos','resetDiscoveries','deleteMystery','exportData']){
 const original=window[name];window[name]=async function(...args){if(!hasSensitiveAccess())return;return original(...args);};
}
const previousDeleteRequest=requestDeleteDiscovery;
requestDeleteDiscovery=function(id){
 if(!isUnlocked(id))return;
 if(!parentPINRecord){setRoute('parent',{tab:'security'});toast('A grown-up needs to set a PIN before deleting discoveries.');return;}
 deleteChallenge={id,pin:true};openV3Dialog(`<section class="v401-panel"><h2>Remove this discovery?</h2><p>The photograph and count for ${E(getAnimal(id)?.name)} will be removed. A published handmade card stays available.</p><form class="v401-pin" data-private-form="delete-one" data-id="${E(id)}"><label>Parent PIN<input name="pin" type="password" pattern="[0-9]{6}" maxlength="6" inputmode="numeric" required></label><div id="v401-message" role="status" aria-live="polite"></div><div class="actions"><button class="btn danger" type="submit">${v3Icon('trash')} Delete discovery</button><button class="btn ghost" type="button" data-v3="close-dialog">Keep it</button></div></form></section>`,'Remove discovery');
};
// Disable the former math-only direct commit route; the new PIN form owns deletion.
commitDeleteDiscovery=async function(id){return requestDeleteDiscovery(id);};

document.addEventListener('input',e=>{
 if(e.target.closest('#supportForm')){captureSupportForm();clearTimeout(supportTimer);supportSaveStatus('Saving draft on this device...');supportTimer=setTimeout(()=>persistSupportDraft().catch(()=>{}),450);}
});
document.addEventListener('change',e=>{if(e.target.closest('#supportForm')){captureSupportForm();clearTimeout(supportTimer);supportTimer=setTimeout(()=>persistSupportDraft().catch(()=>{}),100);}});
document.addEventListener('change',e=>{if(e.target.id==='restoreBackupInput'&&!hasSensitiveAccess()){e.preventDefault();e.stopImmediatePropagation();}},true);
document.addEventListener('click',e=>{
 const sensitive=e.target.closest('[data-v3="restore"],[data-v3="backup-full"],[data-action="export"],[data-action="deletePhotos"],[data-action="resetDiscoveries"],[data-action="deleteMystery"]');
 if(sensitive&&!hasSensitiveAccess()){e.preventDefault();e.stopImmediatePropagation();}
},true);
document.addEventListener('click',async e=>{
 const type=e.target.closest('[data-report-type]'),button=e.target.closest('[data-private-action]');if(!type&&!button)return;e.preventDefault();
 if(privacyBusy)return;
 try{
  if(type){if(!parentUnlocked)return setRoute('parent',{tab:'feedback'});captureSupportForm();await persistSupportDraft();supportDraft=AQSupport.normalize({...supportDraft,type:type.dataset.reportType});supportRevision++;renderParentArea('feedback');await persistSupportDraft();return;}
  const action=button.dataset.privateAction;
  if(action==='recover-pin')return openPINSetup(true);
  if(action==='setup-pin')return openPINSetup();
  if(action==='lock-parent'){relockParent('manual');return;}
  if(action==='cancel-pin'){pendingPIN=null;closeV3Dialog();return;}
  if(!parentUnlocked)return setRoute('parent',{tab:'feedback'});
  if(action==='save-report'){await persistSupportDraft();supportSaveStatus('Draft saved only on this device.');return;}
  if(action==='discard-report'&&confirm('Discard only this feedback draft? The animal journal is kept.')){clearTimeout(supportTimer);await supportWriteTail;await dbSet(PRIVACY_KEYS.report,null);supportDraft=AQSupport.normalize();supportRevision=supportSavedRevision=0;supportPreview=null;renderParentArea('feedback');return;}
  if(action==='copy-report')return await copySupportReport();
  if(action==='download-report')return downloadSupportReport();
  if(action==='email-report')return emailSupportReport();
  if(action==='request-erase')return openEraseConfirmation();
 }catch(error){privacyNotice(error.message||'This action could not finish. Nothing was sent.',true);}
});
document.addEventListener('submit',async e=>{
 const form=e.target,kind=form.dataset.privateForm;if(!kind)return;e.preventDefault();if(privacyBusy)return;
 const data=new FormData(form),serial=privacyAuthSerial;privacyBusy=true;
 const buttons=[...form.querySelectorAll('button[type="submit"]')];buttons.forEach(b=>b.disabled=true);
 try{
  if(kind==='unlock'){
   await verifyParentSecret(String(data.get('pin')||''));if(serial!==privacyAuthSerial)return;
   parentUnlocked=true;const resume=takeParentReturnRoute();if(resume)setRoute(resume.route,resume.params);else setRoute('parentArea',{tab:routeParams.tab||'overview'});restartParentTimer();
  }
  if(kind==='pin-prepare'){
   if(parentPINRecord)await verifyParentSecret(String(data.get('current')||''),pinTask==='recovery');else if(!parentUnlocked)throw Error('A grown-up needs to open parent setup first.');
   if(data.get('pin')!==data.get('repeat'))throw Error('The two new PINs do not match.');
   const created=await AQParentSecurity.create(String(data.get('pin')||''));if(serial!==privacyAuthSerial)throw Error('Setup interrupted. No PIN was changed.');
   pendingPIN=created;showRecoveryAcknowledgement();
  }
  if(kind==='pin-save'){
   if(!pendingPIN||!data.get('saved'))throw Error('Save your recovery key and confirm first.');
   await dbSet(PRIVACY_KEYS.pin,pendingPIN.record);parentPINRecord=pendingPIN.record;pendingPIN=null;privacyChannel?.postMessage({type:'parent-access-changed'});
   if(serial!==privacyAuthSerial)return;parentUnlocked=true;closeV3Dialog();setRoute('parentArea',{tab:'security'});toast('Parent PIN saved. Keep the recovery key private.');
  }
  if(kind==='report-preview'){privacyBusy=false;return await showSupportPreview();}
  if(kind==='erase'){
   if(!data.get('ack')||data.get('confirm')!=='DELETE')throw Error('Type DELETE and confirm the explanation.');
   if(!parentUnlocked)throw Error('Open parent tools first.');await verifyParentSecret(String(data.get('pin')||''));if(serial!==privacyAuthSerial)return;await eraseAppData();
  }
  if(kind==='delete-one'){
   const id=form.dataset.id;if(deleteChallenge?.id!==id)throw Error('Open the discovery again.');
   await verifyParentSecret(String(data.get('pin')||''));if(serial!==privacyAuthSerial)return;
   const animal=getAnimal(id);await transactState(s=>{delete s.discoveries[id];s.favorites=s.favorites.filter(x=>x!==id);if(s.companionId===id)s.companionId=s.favorites[0]||null;s.learning.currentRound=null;});learningRound=null;deleteChallenge=null;closeV3Dialog();setRoute('journal',{category:animal.category});toast('Discovery removed.');
  }
 }catch(error){privacyNotice(error.message||'Unable to save. Nothing was sent.',true);}
 finally{privacyBusy=false;buttons.forEach(b=>b.disabled=false);}
});
