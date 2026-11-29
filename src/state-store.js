/* v3.07 staged state writes. The live journal changes only after IDB commits.
 * IndexedDB/localStorage remain under the existing database and state keys.
 */
let stateWriteTail=Promise.resolve();
let committedJournal=null;
let journalFrozen=false,journalEpoch=0;
function cloneJournal(value){return JSON.parse(JSON.stringify(value));}
function establishCommittedJournal(value){committedJournal=cloneJournal(value);}
function transactState(mutator){
  const epoch=journalEpoch;
  if(journalFrozen)return Promise.reject(new Error("Journal writes paused. Reload after local data changes."));
  const operation=stateWriteTail.catch(()=>{}).then(async()=>{
    if(journalFrozen||epoch!==journalEpoch)throw new Error("Journal changed in another window. Reload before saving.");
    const candidate=cloneJournal(appState);
    const result=await mutator(candidate);
    candidate.updatedAt=new Date().toISOString();candidate.appVersion=APP_VERSION;
    await dbSet(STATE_KEY,candidate);
    appState=candidate;committedJournal=cloneJournal(candidate);
    return result;
  });
  stateWriteTail=operation.catch(()=>{});window.aqSaveQueue=stateWriteTail;
  return operation;
}
// Compatibility for developer fixtures and update/backup flushing. All normal
// UI mutations use transactState instead of modifying live state and saving.
async function saveState(){
  const epoch=journalEpoch;
  if(journalFrozen)throw Error("Journal writes are paused.");
  const snapshot=cloneJournal(appState);
  const operation=stateWriteTail.catch(()=>{}).then(async()=>{
    if(journalFrozen||epoch!==journalEpoch)throw Error("Journal changed. Reload before saving.");
    snapshot.updatedAt=new Date().toISOString();snapshot.appVersion=APP_VERSION;
    try{await dbSet(STATE_KEY,snapshot);appState=snapshot;committedJournal=cloneJournal(snapshot);}
    catch(error){if(committedJournal)appState=cloneJournal(committedJournal);throw error;}
  });
  stateWriteTail=operation.catch(()=>{});window.aqSaveQueue=stateWriteTail;
  return operation;
}
