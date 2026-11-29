/* v3.01 visual layer. Existing discovery IDs and the v2 IndexedDB store are retained. */
function v3Shell(content){
  document.body.classList.add('v3');
  document.body.classList.toggle('v308-complete-screen',playLimitReached()&&['learning','learningFinish','explorerClub','quiz','club'].includes(currentRoute)&&routeParams.tab!=='badges');
  document.body.classList.toggle('v3-game-active',currentRoute==='learning'&&learningRound?.phase==='play'&&!playLimitReached());
  const c=completion(), avatar=appState.profile?.avatar||DEFAULT_EXPLORER_AVATAR;
  app.innerHTML=`<div class="v3-app-shell"><header class="v3-topbar">
    <button class="v3-brand" data-route="home" aria-label="Little Explorer: Animal Quest, home"><img src="./icons/app-icon-192.png" alt=""><span><small>LITTLE EXPLORER</small><strong>Animal Quest</strong></span></button>
    <div class="v3-top-right"><span class="v3-local-note">${v3Icon('lock')} On this device</span><button class="v3-avatar" data-route="profile" aria-label="Explorer profile"><img src="${E(avatar)}" alt=""></button></div>
  </header><main class="view v3-view" id="main-content">${content}</main>
  <nav class="v3-nav" aria-label="Main navigation">${[['home','Explore'],['discover','Discover'],['journal','Journal'],['explorerClub','Learn & Play']].map(([route,label])=>`<button ${route==='explorerClub'?'data-v3="start"':'data-route="'+route+'"'} aria-label="${label}" ${activeNavRoute()===route?'aria-current="page"':''} class="${activeNavRoute()===route?'active':''}"><img src="${NAV_ASSETS[route]}" alt=""><span>${label}</span></button>`).join('')}</nav></div>`;
  if(location.protocol==='file:'&&!sessionStorage.getItem('file-help-seen')) {
    sessionStorage.setItem('file-help-seen','yes');setTimeout(()=>toast('File preview: use the local server for reliable saves and offline installation.'),500);
  }
}
function v3Progress(c=completion(), label='Your animal journal'){
  return `<div class="v3-progress"><div><strong>${E(label)}</strong><span><b>${c.found}</b> / ${c.total}</span></div><div class="v3-progress-track" role="progressbar" aria-label="${E(label)}" aria-valuemin="0" aria-valuemax="${c.total}" aria-valuenow="${c.found}"><i style="width:${c.pct}%"></i></div></div>`;
}
function renderV3Home(){
  const c=completion(), companion=getAnimal(appState.companionId), ready=appState.readyReveals[0];
  const recent=allAnimals().filter(a=>isUnlocked(a.id)).sort((a,b)=>(discoveryFor(b.id).lastDiscoveredAt||'').localeCompare(discoveryFor(a.id).lastDiscoveredAt||'')).slice(0,6);
  shell(`<section class="v3-home">
    <div class="v3-home-heading"><div><p class="eyebrow">YOUR NEXT LITTLE ADVENTURE</p><h1>Hello, ${E(appState.profile?.name||'explorer')}.</h1><p>Discover real animals. Unlock your animal journal.</p></div><span class="v3-version-pill">${APP_VERSION}</span></div>
    ${ready?`<button class="v3-ready-banner" data-route="reveal" data-id="${E(ready.id)}"><span class="v3-ready-question">?</span><span><strong>A discovery is ready!</strong><small>Your grown-up has a surprise.</small></span>${v3Icon('arrow')}</button>`:''}
    <section class="v3-home-hero"><div class="v3-hero-scene"><img src="${E(appState.profile?.avatar||DEFAULT_EXPLORER_IMAGE)}" alt="Explorers on an animal adventure"><div class="v3-hero-overlay"><span class="v3-label-pill">LOOK CLOSELY. WONDER BIG.</span><h2>The world is full<br>of animal friends.</h2></div></div><div class="v3-home-companion">${companion&&isUnlocked(companion.id)?`<button data-route="detail" data-id="${companion.id}" aria-label="Open your explorer companion ${E(companion.name)}">${imgMarkup(companion)}<span>${v3Icon('heart')} ${E(companion.name)}</span></button><p>Your explorer companion</p>`:`${v3Asset('action-favorite')}<h3>Find your favorite friend.</h3><p>Tap the heart on a discovered animal to make it a favorite.</p><button class="v3-text-button" data-route="journal">Open your journal ${v3Icon('arrow')}</button>`}</div></section>
    <div class="v3-home-actions">${[['discover','Discover an animal','nav-camera','Capture a real-world find'],['journal','My animal journal','nav-journal','Your growing sticker collection'],['explorerClub','Play','nav-club','A new connection every question']].map(([route,title,asset,desc])=>`<button class="v3-home-action" ${route==='explorerClub'?'data-v3="start"':'data-route="'+route+'"'}><img src="./assets/nav/${asset}.webp" alt=""><span><strong>${title}</strong><small>${desc}</small></span>${v3Icon('arrow')}</button>`).join('')}</div>
    <section class="v3-home-progress">${v3Progress(c)}</section>
    <button type="button" class="v305-home-feedback" data-route="parent" data-tab="feedback" aria-label="Feedback and bug reports, grown-up check required"><span class="v305-feedback-icon">${v3Icon('message')}</span><span><strong>Feedback &amp; help</strong><small>Report a problem or share an idea</small></span><span class="v305-feedback-gate">${v3Icon('lock')} For grown-ups ${v3Icon('arrow')}</span></button>
    <div class="v3-section-title"><h2>Your explorer map</h2><span>Choose a world</span></div>
    <div class="v3-world-grid">${categoryCounts().map(cat=>{
      const pct=cat.found/cat.total*100, reveal=cat.found>=Math.ceil(cat.total/2);
      const peek=firstAnimalsFor(cat.id,3);
      return `<button class="v3-world" data-route="journal" data-category="${cat.id}" aria-label="${E(cat.label)}, ${cat.found} of ${cat.total} found"><img class="v3-world-image" src="${worldIconPath(cat.id)}" alt="${E(cat.label)}"><div class="v3-world-peek">${peek.map(a=>`<span class="${reveal&&isUnlocked(a.id)?'':'silhouette'}">${imgMarkup(a)}</span>`).join('')}</div><div class="v3-progress-track" role="progressbar" aria-label="${cat.label} progress" aria-valuemin="0" aria-valuemax="${cat.total}" aria-valuenow="${cat.found}"><i style="width:${pct}%"></i></div></button>`;
    }).join('')}</div>
    ${recent.length?`<section><div class="v3-section-title"><h2>Recent discoveries</h2><button class="v3-text-button" data-route="journal">See all ${v3Icon('arrow')}</button></div><div class="v3-recent-grid">${recent.map(a=>animalCard(a,{album:true})).join('')}</div></section>`:''}
    <section class="v3-install-home"><img src="./icons/app-icon-192.png" alt=""><div><strong>Take your journal with you.</strong><p>${isStandalone()?'You are using the installed app window.':'Install from your browser after the app is hosted securely.'}</p></div><button class="btn ghost" data-action="install">${v3Icon('download')} ${deferredInstallPrompt?'Install':'Install help'}</button></section>
    <section class="v3-parent-entry"><img src="./assets/nav/nav-parent-lock.webp" alt=""><div><h2>For the grown-ups</h2><p>Help with mysteries, create animals, and see what your explorers are learning.</p></div><div class="v308-home-parent-actions"><button class="btn ghost" data-route="parent" data-tab="play">${v3Icon('lock')} Quiz play length</button><button class="btn ghost" data-route="parent">${v3Icon('lock')} Parent area</button></div></section>
    <footer class="v3-footer">Little Explorer: Animal Quest ${APP_VERSION}<span>Updated ${APP_UPDATED_AT}</span><button class="v401-privacy-link" data-route="privacy">Privacy &amp; data</button></footer>
  </section>`);
}
function v3AnimalCard(animal,options={}){
  if(!animal)return '';
  const unlocked=isUnlocked(animal.id), action=options.action||'detail';
  const visible=unlocked||action==='selectAnimal'||options.revealLockedImage;
  const fav=appState.favorites.includes(animal.id);
  const searchable=[animal.name,animal.category,animal.animalClass,animal.familyGroup,...asList(animal.eats),...asList(animal.aliases)].join(' ').toLowerCase();
  return `<button type="button" class="animal-card v3-sticker ${visible?'is-revealed':'is-mystery'} ${options.album?'album-card':''}" ${!visible?`data-peek-id="${E(animal.id)}"`:""} data-action="${action}" data-id="${E(animal.id)}" data-category="${E(animal.category)}" data-name="${E(animal.name.toLowerCase())}" data-search="${E(searchable)}" aria-label="${E(animal.name)}, ${unlocked?'discovered':action==='selectAnimal'?'choose animal':'not discovered'}"><div class="v3-sticker-art" style="${cssBg(visible?cardBgPath(animal.category):lockedBgPath(animal.category))}">${imgMarkup(animal)}${!visible?'<span class="v3-mystery-mark">?</span><span class="v307-peek-hint" aria-hidden="true">'+v3Icon('eye')+'</span>':''}${unlocked?`<span class="v3-sticker-status">${v3Icon(fav?'heart':'check')}</span>`:''}</div><strong>${E(animal.name)}</strong></button>`;
}
function renderV3Journal(category='All'){
  const total=completion(),filtered=allAnimals().filter(a=>category==='Favorites'?appState.favorites.includes(a.id)&&isUnlocked(a.id):category==='All'||a.category===category);
  shell(`<section class="v3-journal"><div class="v3-page-head"><div><p class="eyebrow">Your field journal</p><h1>${category==='Favorites'?'Favorite friends':category==='All'?'Every discovery belongs here.':E(category)+' album'}</h1><p class="v3-lead">Hold a grey animal picture to peek. Release to hide.</p></div><div class="v3-total-progress">${v3Progress(total,'All discoveries')}</div></div>
    <div class="v3-album-tabs" role="group" aria-label="Animal collections"><button data-route="journal" data-category="All" class="${category==='All'?'active':''}" aria-label="All animals"><img src="./assets/nav/nav-journal.webp" alt=""><span>All</span></button><button data-route="journal" data-category="Favorites" class="${category==='Favorites'?'active':''}" aria-label="Favorite animals">${v3Asset('action-favorite')}<span>Favorites</span></button>${categoryCounts().map(c=>`<button class="${category===c.id?'active':''}" data-route="journal" data-category="${c.id}" aria-label="${c.label}, ${c.found} of ${c.total} discovered"><img src="${worldIconPath(c.id)}" alt="${c.label}"><div class="v3-progress-track"><i style="width:${c.found/c.total*100}%"></i></div></button>`).join('')}</div>
    <div class="v3-journal-caption"><strong>${category==='All'?'Your collection':E(category)}</strong><span>${filtered.filter(a=>isUnlocked(a.id)).length} / ${filtered.length} found</span></div>
    <div class="v3-album-grid">${filtered.map(a=>animalCard(a,{album:true})).join('')}</div>${!filtered.length?`<section class="v3-empty-learning">${v3Asset('action-favorite')}<div><h2>Your favorites will live here.</h2><p>Discover an animal, open its card, and tap the heart.</p><button class="btn green" data-route="journal">Open journal</button></div></section>`:''}
  </section>`);
}
function foodAsset(food){
  const s=food.toLowerCase();
  if(/sea animals|shellfish/.test(s))return 'food-shellfish'; if(/fish food/.test(s))return 'food-fish-feed'; if(/bamboo/.test(s))return 'food-bamboo';
  if(/nectar/.test(s))return 'food-nectar';if(/grass|hay/.test(s))return 'food-grass-hay';
  if(/seed|grain/.test(s))return 'food-seeds-grains';if(/nut/.test(s))return 'food-nuts';
  if(/fruit|berr/.test(s))return 'food-fruit';if(/insect|bug/.test(s))return 'food-insects';
  if(/fish/.test(s))return 'food-fish';if(/small mammals/.test(s))return 'food-small-mammals';if(/meat|tiny animals/.test(s))return 'food-meat';
  if(/soil matter|decay|plant matter/.test(s))return 'food-leaf-litter';
  if(/plant|leav|veget/.test(s))return 'food-plants';return 'topic-food';
}
function habitatAsset(home){
 const s=home.toLowerCase();
 if(/arctic|snow|ice/.test(s))return 'habitat-snow-ice';if(/coast|shore|tide pool|estuar/.test(s))return 'habitat-coast';
 if(/river|wetland/.test(s))return 'habitat-river';if(/pond|water|wet place/.test(s))return 'habitat-pond';
 if(/forest/.test(s))return 'habitat-forest';if(/grassland|field|hill/.test(s))return 'habitat-grassland';
 if(/soil|under rock|damp/.test(s))return 'habitat-soil';if(/tree|leaves/.test(s))return 'habitat-tree';
 if(/farm/.test(s))return 'habitat-farm';if(/cit|park|sidewalk|wall|neighbor/.test(s))return 'habitat-city-park';
 if(/home|garden|flower|corner/.test(s))return 'habitat-home';return 'topic-habitat';
}
function cardFoods(a){
 let list=asList(a.eats);
 if(a.id==='worm'||a.id==='pill-bug')return [{label:'Decaying leaves',icon:'food-leaf-litter'}];
 return list.map(label=>({label,icon:foodAsset(label)}));
}
function cardHabitats(a){return asList(a.livesIn).filter(h=>h!=='Zoos'&&h!=='Land').map(label=>({label,icon:habitatAsset(label)}));}
function relativeGroup(a){
 const groups=[['Dog family','dog coyote'],['Cat family','cat lion tiger'],['Rabbit relatives','rabbit wild-rabbit'],['Horse family','horse donkey zebra'],['Rodents','hamster guinea-pig squirrel capybara'],['Bear family','panda-bear polar-bear']];
 for(const [label,ids] of groups){if(ids.split(' ').includes(a.id))return {label,ids:ids.split(' '),relation:label!=='Rodents'};}
 const type=a.animalClass==='Invertebrate'?(a.id==='snail'?'Mollusk':'Worm'):a.animalClass;
 return {label:type||'Animal group',ids:allAnimals().filter(x=>x.animalClass===a.animalClass).map(x=>x.id),relation:false};
}
function visualTokens(tokens){return `<div class="v3-visual-tokens">${tokens.map(t=>`<div>${v3Asset(t.icon)}<span>${E(t.label)}</span></div>`).join('')}</div>`;}
function renderV3Detail(id){
  const a=getAnimal(id);if(!a)return setRoute('journal');
  const unlocked=isUnlocked(id),d=discoveryFor(id),fav=appState.favorites.includes(id), tab=routeParams.tab||'food',group=relativeGroup(a);
  const siblings=group.ids.filter(i=>i!==id&&isUnlocked(i)).slice(0,4);
  const food=cardFoods(a),homes=cardHabitats(a);
  let panel='';
  if(unlocked){
    if(tab==='food')panel=`<h2>What is on the menu?</h2>${reviewedFoodTokens(food)}<p>These are examples of foods, not the animal's entire diet.</p><small>Observe wild animals. Do not feed them.</small>${a.dietNote?`<details class="v306-data-note"><summary>Grown-up food note</summary><p>${E(a.dietNote)}</p></details>`:''}`;
    if(tab==='habitat')panel=`<h2>Places to explore</h2>${visualTokens(homes.length?homes:[{label:'Ask a grown-up',icon:'topic-habitat'}])}<p>These places can overlap. A zoo is where we might meet an animal, not its natural habitat.</p>`;
    if(tab==='family')panel=`<h2>${E(group.label)}</h2><div class="v3-relatives-strip">${miniAnimal(id)}<span class="v3-related-connector">${v3Asset('topic-family')}</span>${siblings.length?siblings.map(i=>miniAnimal(i)).join(''):'<span class="v3-relative-missing">?</span>'}</div><p>${group.relation?'Meet related kinds of animals, not just animals with similar colors.':group.label==='Rodents'?'Rodents are a broad group, not a single close family.':'This is a broad animal group, not a close family.'}</p><small>${siblings.length?'Your discovered relatives appear here.':'Discover related animals to see them beside this one.'}</small>`;
    if(tab==='size')panel=sizeCardMarkup(a);
  }
  shell(`<section class="v3-detail ${unlocked?'':'v3-detail-locked'}"><div class="v3-detail-top"><button class="v3-circle" data-route="journal" data-category="${E(a.category)}" aria-label="Back to ${E(a.category)} journal">${v3Icon('back')}</button><span class="v3-soft-label">${E(a.category)} / ${unlocked?'Discovered':'Waiting to be discovered'}</span>${unlocked?`<button class="v3-circle v3-heart ${fav?'is-favorite':''}" data-v3="favorite" data-id="${E(id)}" aria-label="${fav?'Remove from':'Add to'} favorites" aria-pressed="${fav}">${v3Icon('heart')}</button>`:'<span class="v3-circle" aria-hidden="true">?</span>'}</div>
    <div class="v3-detail-layout"><article class="v3-animal-portrait"><div class="v3-detail-scene" ${!unlocked?`data-peek-id="${E(id)}" tabindex="0" role="button" aria-label="Hold Space or hold the picture to peek at ${E(a.name)}"`:""} style="${cssBg(unlocked?cardBgPath(a.category):lockedBgPath(a.category))}">${imgMarkup(a)}${unlocked?`<span class="v3-discovered-seal">${v3Icon('check')} Discovered</span>`:'<span class="v3-detail-question">?</span>'}</div><div class="v3-detail-name"><h1>${E(a.name)}</h1>${unlocked?`<span>Found ${d.timesFound||1} time${d.timesFound===1?'':'s'}</span>`:''}</div>${unlocked?`<div class="v3-portrait-actions"><button class="v3-text-button ${appState.companionId===id?'chosen':''}" data-v3="companion" data-id="${E(id)}">${v3Icon('star')} ${appState.companionId===id?'Your companion':'Make my companion'}</button><button class="v3-circle danger" data-v3="delete-guarded" data-id="${E(id)}" aria-label="Delete discovery, grown-up confirmation required">${v3Icon('trash')}</button></div>`:''}</article>
    <div class="v3-detail-learning">${unlocked?`<div class="v3-attribute-tabs" role="group" aria-label="Learn about this animal">${V3_TOPICS.map(t=>`<button data-v3="detail-tab" data-tab="${t.id}" aria-pressed="${tab===t.id}" class="${tab===t.id?'active':''}">${v3Asset(t.icon)}<span>${t.short}</span></button>`).join('')}</div><section class="v3-attribute-panel">${panel}<button class="btn green" data-v3="learn-animal" data-topic="${tab}" data-id="${E(id)}">${v3Icon('eye')} Explore this idea</button></section>`:`<section class="v3-locked-panel">${v3Asset('action-look-closely')}<h2>A new friend is waiting.</h2><p>Hold the picture to peek. Release to hide.</p><button class="btn ghost" data-peek-toggle="${E(id)}" aria-pressed="false">${v3Icon("eye")} Preview for a moment</button><p>Photograph this animal, then match it to unlock its card.</p><button class="btn green" data-route="discover">${v3Icon('camera')} Discover</button></section>`}</div></div>
    ${unlocked?`<div class="v3-detail-bottom"><section class="v3-facts"><p class="eyebrow">Wonder together</p>${funFactsFor(a).map((f,i)=>`<div><span>${i?'02':'01'}</span><p>${E(f)}</p></div>`).join('')}</section><section class="v3-discovery-photo v304-photo-panel"><header><strong>My discovery photo</strong><span>${v3Icon('camera')}</span></header>${d.latestPhoto?`<button class="v304-photo-open" data-v3="photo-zoom" data-id="${E(id)}" aria-label="Enlarge your ${E(a.name)} discovery photo"><img src="${E(d.latestPhoto)}" alt="Your saved ${E(a.name)} photograph"><span>${v3Icon('eye')}</span></button>`:`<div class="v3-no-photo">${v3Icon('camera')}</div>`}<small>Photo saved ${E(formatDate(d.photoCapturedAt||d.lastDiscoveredAt))}</small><button class="v3-text-button" data-route="discover">${v3Icon('camera')} Find again</button></section></div>`:''}
  </section>`);
}
async function toggleFavorite(id){
 if(!isUnlocked(id))return;
 await transactState(s=>{s.favorites=s.favorites.includes(id)?s.favorites.filter(x=>x!==id):[...s.favorites,id];if(s.companionId===id&&!s.favorites.includes(id))s.companionId=s.favorites[0]||null;});
 renderRoute();
}
async function chooseCompanion(id){
 if(!isUnlocked(id))return;
 await transactState(s=>{if(!s.favorites.includes(id))s.favorites.push(id);s.companionId=id;});toast('Your explorer companion is ready.');renderRoute();
}
function renderV3Profile(){
 const p=appState.profile||{},favorites=appState.favorites.filter(isUnlocked);
 shell(`<section class="panel"><div class="v3-page-head"><div><p class="eyebrow">Your local explorer card</p><h1>Who is exploring?</h1><p>One explorer, or a shared family adventure. No account needed.</p></div></div><form class="form-card" data-submit="profile"><div class="avatar-preview"><img src="${E(p.avatar||DEFAULT_EXPLORER_AVATAR)}" alt="Explorer avatar"></div><label>Explorer name<input name="name" required maxlength="80" value="${E(p.name||'')}" placeholder="Simon and Olivia"></label><label>Choose a profile picture<input id="profileAvatarInput" type="file" accept="image/*"></label><input type="hidden" name="favoriteAnimal" value="${E(p.favoriteAnimal||'')}"><button class="btn green" type="submit">${v3Icon('check')} Save explorer</button></form><h2>Your favorite friends</h2><p>Tap a heart on an animal card. Your companion appears at base camp.</p><div class="v3-recent-grid">${favorites.map(id=>animalCard(getAnimal(id),{album:true})).join('')}</div>${!favorites.length?'<p>No favorites yet.</p>':''}</section>`);
}
let deleteChallenge=null;
function requestDeleteDiscovery(id){
 if(!isUnlocked(id))return;
 const a=8+Math.floor(Math.random()*8), b=5+Math.floor(Math.random()*8);deleteChallenge={id,answer:a+b};
 openV3Dialog(`<div class="v3-delete-art">${v3Icon('trash')}</div><h2>Remove this discovery?</h2><p>This removes the saved photo and count for ${E(getAnimal(id).name)}. The animal becomes a grey shape again. A handmade card itself remains published.</p><label class="v3-gate-label">Grown-up check: ${a} + ${b}<input id="deleteGate" inputmode="numeric" autocomplete="off" aria-label="Grown-up math answer"></label><div class="actions"><button class="btn ghost" data-v3="close-dialog">${v3Icon('back')} Keep it</button><button class="btn danger" data-v3="confirm-delete" data-id="${E(id)}">${v3Icon('trash')} Delete discovery</button></div>`,'Delete discovery');
}
async function commitDeleteDiscovery(id){
 if(deleteChallenge?.id!==id||Number(document.getElementById('deleteGate')?.value)!==deleteChallenge.answer)return toast('A grown-up needs to answer the check.');
 if(window.aqDeleteBusy)return;window.aqDeleteBusy=true;
 try{const a=getAnimal(id);await transactState(s=>{delete s.discoveries[id];s.favorites=s.favorites.filter(x=>x!==id);if(s.companionId===id)s.companionId=s.favorites[0]||null;s.learning.currentRound=null;});
 learningRound=null;deleteChallenge=null;closeV3Dialog();setRoute('journal',{category:a.category});toast('Discovery removed. You can find this animal again.');}
 finally{window.aqDeleteBusy=false;}
}
function downloadJson(obj,filename){const url=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);}
async function exportFullBackup(){
 if(!parentUnlocked)return setRoute('parent');
 if(typeof flushHandmadeDraft==='function')await flushHandmadeDraft();await stateWriteTail;
 downloadJson({format:'little-explorer-full-backup',schemaVersion:1,appVersion:APP_VERSION,exportedAt:new Date().toISOString(),state:appState},`little-explorer-full-backup-${new Date().toISOString().slice(0,10)}.json`);toast('Full backup created, including local images. Keep it private.');
}
function fullBackupControls(){return `<div class="setting-row"><div><strong>Full backup, including images</strong><p>Save discoveries, photos, handmade art, favorites, and learning history. This file contains your private pictures.</p></div><button class="btn green" data-v3="backup-full">${v3Icon('download')} Full backup</button></div><div class="setting-row"><div><strong>Restore a full backup</strong><p>Replaces this device's journal after confirmation. Old metadata-only exports cannot recover missing images.</p></div><button class="btn ghost" data-v3="restore">${v3Icon('retry')} Restore</button><input type="file" id="restoreBackupInput" accept="application/json,.json" hidden></div>`;}
document.addEventListener('change',async event=>{
 if(event.target.id!=='restoreBackupInput')return;
 const file=event.target.files?.[0];if(!file||!parentUnlocked)return;
 try{
  if(file.size>40*1024*1024)throw Error('This backup is larger than 40 MB.');
  const data=JSON.parse(await file.text());
  if(data.format!=='little-explorer-full-backup'||data.schemaVersion!==1||!data.state||typeof data.state!=='object')throw Error('Choose a full Animal Quest backup, not a metadata-only export.');
  const next=normalizeLoadedState(data.state);
  if(next.customAnimals.length>500||next.mysteries.length>500)throw Error('Backup contains too many records.');
  const known=new Set([...animals.map(a=>a.id),...next.customAnimals.map(a=>a.id)]);
  for(const [id,d] of Object.entries(next.discoveries)){if(!known.has(id)||!d||typeof d!=='object')throw Error('Backup contains an unknown or invalid discovery.');}
  const safeImage=x=>x==null||x===''||typeof x==='string'&&(/^data:image\/(png|jpeg|webp|gif);base64,/.test(x)||/^\.\/assets\//.test(x));
  for(const img of [next.profile?.avatar,...Object.values(next.discoveries).map(d=>d.latestPhoto),...next.customAnimals.map(a=>a.image),...next.mysteries.map(m=>m.photo),...next.readyReveals.map(r=>r.photo),next.handmadeDraft?.image]){if(!safeImage(img))throw Error('Backup has an unsupported image reference.');}
  if(!confirm(`Replace the current local journal with this backup?\n\n${Object.keys(next.discoveries).length} discoveries, ${next.customAnimals.length} handmade cards.\nExport your current journal first to keep both.`))return;
  if(typeof flushHandmadeDraft==='function')await flushHandmadeDraft();
  await transactState(s=>{for(const key of Object.keys(s))delete s[key];Object.assign(s,next);});
  if(typeof clearHandmadeEditorBuffer==='function')clearHandmadeEditorBuffer();
  learningRound=null;learningSession=cloneJournal(appState.learning.session);toast('Full backup restored.');setRoute('home');
 }catch(error){alert('Backup not restored: '+error.message);}
});
function v3InstallHelp(){
 if(isStandalone())return openV3Dialog('<h2>You are in an app window</h2><p>This detects how this window is running, not whether the app is installed elsewhere. To reinstall, close it and open the same site in a normal browser tab.</p><p>Do not clear site data to troubleshoot installation: local photos and progress can be lost. Make a full backup first.</p><button class="btn green" data-v3="close-dialog">Got it</button>','Installation help');
 return openV3Dialog(`<h2>Take Animal Quest with you</h2><p>A web app installs from a secure hosted address. A local file is only a preview.</p><h3>Android / Pixel</h3><p>In Chrome, open the browser menu and choose Install app or Add to Home screen. Removing a shortcut is different from uninstalling.</p><h3>iPhone / iPad</h3><p>In Safari, open Share, then Add to Home Screen. The browser controls this step.</p><h3>Desktop</h3><p>Use the browser's install action, when available. The in-app prompt only appears when the browser offers it.</p><p><strong>Protect your discoveries:</strong> keep the same website address and export a full backup before changing sites or clearing storage.</p><button class="btn green" data-v3="close-dialog">${v3Icon('check')} Got it</button>`,'Install Animal Quest');
}
