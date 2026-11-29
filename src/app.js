const APP_VERSION = window.APP_BUILD.version;
const APP_UPDATED_AT = window.APP_BUILD.updated;
const DB_NAME = 'little-explorer-animal-quest-db';
const DATA_URL = './data/animals.json';
const STORE_NAME = 'kv';
const STATE_KEY = 'animalQuestState';
const DEFAULT_EXPLORER_IMAGE = './assets/default-explorer.webp';
const DEFAULT_EXPLORER_AVATAR = './assets/default-explorer-avatar.webp';


const CATEGORIES = [
  { id: 'Pets', label: 'Pets', emoji: '🐾', note: 'Animal friends near home.', color: 'pets' },
  { id: 'Farm', label: 'Farm', emoji: '🏡', note: 'Animals from farms and fields.', color: 'farm' },
  { id: 'Bugs', label: 'Bugs', emoji: '🐞', note: 'Tiny explorers and little creatures.', color: 'bugs' },
  { id: 'City', label: 'City', emoji: '🏙️', note: 'Animals in parks, yards, and neighborhoods.', color: 'city' },
  { id: 'Wild', label: 'Wild', emoji: '🌲', note: 'Animals from the wilder world.', color: 'wild' },
  { id: 'Zoo', label: 'Zoo', emoji: '🦁', note: 'Big world animals often seen at zoos.', color: 'zoo' },
  { id: 'Other', label: 'Special', emoji: '✨', note: 'Handmade discoveries.', color: 'other' }
];

const NAV_ASSETS = {
  home: './assets/nav/nav-map.webp',
  discover: './assets/nav/nav-camera.webp',
  journal: './assets/nav/nav-journal.webp',
  explorerClub: './assets/nav/nav-club.webp',
  parent: './assets/nav/nav-parent-lock.webp'
};


const DEFAULT_SETTINGS = {
  cameraEnabled: true,
  manualUnlockEnabled: false,
  soundsEnabled: false
};

const app = document.getElementById('app');
let db = null;
let deferredInstallPrompt = null;
let currentRoute = 'home';
let routeParams = {};
let pendingPhoto = null;
let handmadeImageDraft = null;
let quizDraft = null;
let parentUnlocked = false;
let parentChallenge = null;
let animals = [];
let appState = {
  profile: null,
  discoveries: {},
  customAnimals: [],
  mysteries: [],
  readyReveals: [],
  settings: { ...DEFAULT_SETTINGS },
  quizWins: 0
};

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  deferredInstallPrompt = event;
  if(currentRoute==='home')renderRoute();
});

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  toast('Installed on this device.');
  if(currentRoute==='home')renderRoute();
});

function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function uid(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function slugify(value = '') {
  return String(value).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'animal';
}

function asList(value) {
  if (Array.isArray(value)) return value.filter(Boolean);
  return String(value || '').split(',').map(v => v.trim()).filter(Boolean);
}

function categoryInfo(category) {
  return CATEGORIES.find(c => c.id === category) || CATEGORIES[CATEGORIES.length - 1];
}

function categoryClass(category) {
  return `theme-${categoryInfo(category).color}`;
}

function categorySlug(category) {
  return categoryInfo(category).color || slugify(category || 'other');
}

function worldIconPath(category) {
  const slug = categorySlug(category);
  if (slug === 'other') return './assets/nav/nav-parent-lock.webp';
  return `./assets/world-icons/icon-world-${slug}.webp`;
}

function worldBgPath(category) {
  const slug = categorySlug(category);
  if (slug === 'other') return './assets/worlds/bg-world-pets.webp';
  return `./assets/worlds/bg-world-${slug}.webp`;
}

function cardBgPath(category) {
  const slug = categorySlug(category);
  if (slug === 'other') return './assets/card-backgrounds/card-bg-pets.webp';
  return `./assets/card-backgrounds/card-bg-${slug}.webp`;
}

function lockedBgPath(category) {
  const slug = categorySlug(category);
  if (slug === 'other') return './assets/locked-backgrounds/locked-bg-pets.webp';
  return `./assets/locked-backgrounds/locked-bg-${slug}.webp`;
}

function cssBg(url) {
  return `background-image:url('${escapeHtml(url)}')`;
}

function firstValue(value, fallback = 'Unknown') {
  const list = asList(value);
  return list[0] || fallback;
}

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function openDb() {
  return new Promise(resolve => {
    if (!('indexedDB' in window)) return resolve(null);
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) database.createObjectStore(STORE_NAME, { keyPath: 'key' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  });
}

function dbGet(key) {
  if (!db) {
    try { return Promise.resolve(JSON.parse(localStorage.getItem(key) || 'null')); } catch (_) { return Promise.resolve(null); }
  }
  return new Promise(resolve => {
    const request = db.transaction(STORE_NAME).objectStore(STORE_NAME).get(key);
    request.onsuccess = () => resolve(request.result ? request.result.value : null);
    request.onerror = () => resolve(null);
  });
}

function dbSet(key, value) {
  if (!db) {
    try { localStorage.setItem(key, JSON.stringify(value)); return Promise.resolve(); }
    catch (error) { return Promise.reject(error); }
  }
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Could not save local data.'));
    tx.onabort = () => reject(tx.error || new Error('Saving was interrupted.'));
    tx.objectStore(STORE_NAME).put({ key, value });
  });
}

async function loadAnimals() {
  if (window.location.protocol !== 'file:') {
    try {
      const response = await fetch(DATA_URL, { cache: 'no-store' });
      if (response.ok) return await response.json();
    } catch (error) {
      console.warn('Could not fetch animals.json. Using embedded animal data if available.', error);
    }
  }
  if (Array.isArray(window.ANIMALS_DATA)) return window.ANIMALS_DATA;
  throw new Error('Animal data could not be loaded. Use the local server or deploy the folder containing index.html.');
}

function normalizeLoadedState(raw) {
  const clean = raw && typeof raw === 'object' ? raw : {};
  const discoveries = clean.discoveries && !Array.isArray(clean.discoveries) && typeof clean.discoveries === 'object' ? clean.discoveries : {};
  const availableIds = new Set([...animals.map(a=>a.id), ...(Array.isArray(clean.customAnimals)?clean.customAnimals:[]).map(a=>a.id)]);
  let favorites = Array.isArray(clean.favorites) ? [...new Set(clean.favorites)].filter(id=>availableIds.has(id)&&discoveries[id]) : [];
  if (!favorites.length && clean.profile?.favoriteAnimal) {
    const match=animals.find(a=>a.name.toLowerCase()===String(clean.profile.favoriteAnimal).trim().toLowerCase());
    if(match&&discoveries[match.id])favorites=[match.id];
  }
  return {
    ...clean, schemaVersion: 3,
    profile: clean.profile && typeof clean.profile==='object' ? clean.profile : null,
    discoveries,
    customAnimals: Array.isArray(clean.customAnimals) ? clean.customAnimals : [],
    mysteries: Array.isArray(clean.mysteries) ? clean.mysteries : [],
    readyReveals: Array.isArray(clean.readyReveals) ? clean.readyReveals : [],
    settings: { ...DEFAULT_SETTINGS, ...(clean.settings || {}) },
    quizWins: Math.max(0, Number(clean.quizWins || 0)),
    favorites, companionId: favorites.includes(clean.companionId)?clean.companionId:favorites[0]||null,
    preferences: { mode:'picture', ...(clean.preferences||{}), mode:clean.preferences?.mode==='reading'?'reading':'picture' },
    handmadeDraft: clean.handmadeDraft&&typeof clean.handmadeDraft==='object'?clean.handmadeDraft:null,
    learning: { recentBoards:Array.isArray(clean.learning?.recentBoards)?clean.learning.recentBoards.slice(-24):[],currentRound:clean.learning?.currentRound||null,session:clean.learning?.session||{completed:0,concepts:[],guide:'boy'},concepts: clean.learning?.concepts && typeof clean.learning.concepts==='object' ? clean.learning.concepts : {}, history:Array.isArray(clean.learning?.history)?clean.learning.history.slice(-120):[] }
  };
}

async function saveState() {
  appState.updatedAt = new Date().toISOString();
  appState.appVersion = APP_VERSION;
  const snapshot = JSON.parse(JSON.stringify(appState));
  window.aqSaveQueue = (window.aqSaveQueue || Promise.resolve()).catch(()=>{}).then(()=>dbSet(STATE_KEY, snapshot));
  await window.aqSaveQueue;
}

function allAnimals() {
  return [
    ...animals,
    ...appState.customAnimals.filter(a => a.published)
  ].sort((a, b) => {
    const ai = CATEGORIES.findIndex(c => c.id === a.category);
    const bi = CATEGORIES.findIndex(c => c.id === b.category);
    if (ai !== bi) return ai - bi;
    return a.name.localeCompare(b.name);
  });
}

function getAnimal(id) {
  return allAnimals().find(a => a.id === id) || appState.customAnimals.find(a => a.id === id) || animals.find(a => a.id === id) || null;
}

function discoveryFor(id) {
  return appState.discoveries[id] || null;
}

function isUnlocked(id) {
  return Boolean(discoveryFor(id));
}

function completion() {
  const total = allAnimals().length;
  const found = allAnimals().filter(a => isUnlocked(a.id)).length;
  return { total, found, pct: total ? Math.round(found / total * 100) : 0 };
}

function categoryCounts() {
  const list = allAnimals();
  return CATEGORIES.filter(c => list.some(a => a.category === c.id)).map(c => {
    const animalsInCategory = list.filter(a => a.category === c.id);
    const found = animalsInCategory.filter(a => isUnlocked(a.id)).length;
    return { ...c, total: animalsInCategory.length, found, animals: animalsInCategory };
  });
}

function firstAnimalsFor(category, count = 3) {
  const list = allAnimals().filter(a => a.category === category);
  const foundFirst = [...list].sort((a, b) => Number(isUnlocked(b.id)) - Number(isUnlocked(a.id)) || a.name.localeCompare(b.name));
  return foundFirst.slice(0, count);
}

function imgMarkup(animal, className = 'animal-img') {
  if (!animal) return '';
  const src = window.ANIMAL_STICKERS?.[animal.id] || animal.image || animal.imageData || '';
  if (!src) return '<div class="image-placeholder">?</div>';
  return `<img class="${className}" src="${escapeHtml(src)}" alt="${escapeHtml(animal.name)}" loading="lazy" draggable="false">`;
}

function activeNavRoute() {
  if (['picker', 'unlock', 'mysterySubmitted', 'reveal', 'confirmAnimal'].includes(currentRoute)) return 'discover';
  if (currentRoute === 'detail') return 'journal';
  if (['quiz', 'club', 'explorerClub', 'learning', 'learningFinish'].includes(currentRoute)) return 'explorerClub';
  return currentRoute;
}

function navButton(route, label, icon) {
  const active = activeNavRoute() === route;
  const asset = NAV_ASSETS[route];
  return `<button type="button" class="nav-btn ${active ? 'active' : ''}" data-route="${route}" aria-label="${escapeHtml(label)}">
    <span class="nav-img">${asset ? `<img src="${asset}" alt="">` : icon}</span><strong>${escapeHtml(label)}</strong>
  </button>`;
}

function shell(content) { return v3Shell(content); }

// Adult tools remain unlocked only within one parent workflow. Child navigation relocks.
function isParentWorkflow(route, params={}) {
 return ['parent','parentArea','handmade'].includes(route) ||
   ['picker','confirmAnimal','photoChoice'].includes(route)&&['manual','linkMystery'].includes(params.mode);
}
function pendingMysteries() { return appState.mysteries.filter(m=>!m.status||m.status==='pending'); }
function setRoute(route, params = {}) {
  if(typeof beforeAppRoute==='function')beforeAppRoute(route,params);
  if(parentUnlocked&&!isParentWorkflow(route,params)) { parentUnlocked=false;parentChallenge=null; }
  const changed = currentRoute !== route;
  if(currentRoute==='photoChoice' && route!=='photoChoice' && !window.aqUnlockBusy) photoDecision=null;
  if(changed)document.querySelector('.toast')?.remove();
  currentRoute = route; routeParams = params;
  renderRoute();
  if(changed)window.scrollTo({top:0,behavior:'instant'});
}

function renderRoute() {
  switch (currentRoute) {
    case 'home': return renderHome();
    case 'discover': return renderDiscover();
    case 'picker': return renderPicker(routeParams);
    case 'photoChoice': return renderPhotoChoice();
    case 'confirmAnimal': return renderConfirmAnimal(routeParams);
    case 'unlock': return renderUnlock(routeParams);
    case 'journal': return renderJournal(routeParams.category || 'All');
    case 'detail': return renderDetail(routeParams.id);
    case 'quiz': return renderExplorerClub();
    case 'club': return renderExplorerClub();
    case 'explorerClub': return renderExplorerClub();
    case 'profile': return renderProfile();
    case 'learning': return renderLearning();
    case 'learningFinish': return renderLearningFinish();
    case 'parent': return renderParentGate();
    case 'parentArea': return renderParentArea(routeParams.tab || 'overview');
    case 'handmade': return renderHandmade(routeParams);
    case 'mysterySubmitted': return renderMysterySubmitted();
    case 'reveal': return renderReveal(routeParams.id);
    default: return renderHome();
  }
}

function progressBar(c = completion()) {
  const totalSegments = 10;
  const filledSegments = Math.round((c.pct / 100) * totalSegments);
  const segments = Array.from({ length: totalSegments }, (_, i) => `<span class="${i < filledSegments ? 'filled' : ''}">🐾</span>`).join('');
  return `<div class="progress-block visual-progress-block" aria-label="${c.found} of ${c.total} animals discovered">
    <div class="progress-label"><strong>Animal Journal</strong><span>${c.found}/${c.total}</span></div>
    <div class="progress-track visual-progress-track"><i style="width:${c.pct}%"></i></div>
    <div class="paw-progress" aria-hidden="true">${segments}</div>
  </div>`;
}

function installBlock() {
  if (isStandalone()) return '';
  return `<section class="install-strip">
    <div><strong>Install Animal Quest</strong><span>Deploy it once, then save it to a phone, tablet, or desktop and use it offline after it loads.</span></div>
    <button type="button" class="btn compact blue" data-action="install">${deferredInstallPrompt ? 'Install App' : 'How to Install'}</button>
  </section>`;
}

function renderHome() { return renderV3Home(); }

function categoryTile(cat) {
  const pct = cat.total ? Math.round(cat.found / cat.total * 100) : 0;
  const halfTarget = Math.max(1, Math.ceil(cat.total / 2));
  const mapRevealed = cat.found >= halfTarget;
  const preview = allAnimals().filter(a => a.category === cat.id).slice(0, 4);
  return `<button type="button" class="category-tile visual-world-card progress-only-world ${categoryClass(cat.id)} ${mapRevealed ? 'map-revealed' : 'map-mystery'}" data-route="journal" data-category="${cat.id}" style="${cssBg(worldBgPath(cat.id))}" aria-label="${escapeHtml(cat.label)} ${cat.found} of ${cat.total} discovered">
    <div class="world-image-focus"><img src="${worldIconPath(cat.id)}" alt="${escapeHtml(cat.label)}"></div>
    <div class="map-animal-peek">
      ${preview.map(a => `<span class="map-peek ${isUnlocked(a.id) && mapRevealed ? 'seen' : 'hidden'}">${imgMarkup(a)}</span>`).join('')}
      ${!mapRevealed ? `<b class="map-lock-note">?</b>` : ''}
    </div>
    <div class="mini-progress category-bar-only" aria-hidden="true"><i style="width:${pct}%"></i></div>
    <span class="sr-only">${cat.label}: ${cat.found} of ${cat.total} discovered.</span>
  </button>`;
}



function earnedBadges() {
  const counts = Object.fromEntries(categoryCounts().map(c => [c.id, c.found]));
  const found = completion().found;
  const repeat = Object.values(appState.discoveries).some(d => d.timesFound >= 3);
  const handmade = appState.customAnimals.some(a => a.published);
  return [
    { name: 'First Discovery', icon: '🐾', earned: found >= 1, hint: 'Find your first animal.', tone: 'gold' },
    { name: 'Three Finds', icon: '🧭', earned: found >= 3, hint: 'Discover 3 animals.', tone: 'map' },
    { name: 'Ten Finds', icon: '🏆', earned: found >= 10, hint: 'Discover 10 animals.', tone: 'trophy' },
    { name: 'Pet Pal', icon: '🏠', earned: (counts.Pets || 0) >= 3, hint: 'Find 3 pets.', tone: 'pets' },
    { name: 'Farm Friend', icon: '🚜', earned: (counts.Farm || 0) >= 3, hint: 'Find 3 farm animals.', tone: 'farm' },
    { name: 'Bug Buddy', icon: '🐞', earned: (counts.Bugs || 0) >= 3, hint: 'Find 3 bugs.', tone: 'bugs' },
    { name: 'City Explorer', icon: '🌆', earned: (counts.City || 0) >= 3, hint: 'Find 3 city animals.', tone: 'city' },
    { name: 'Wild Tracker', icon: '🐾', earned: (counts.Wild || 0) >= 2, hint: 'Find 2 wild animals.', tone: 'wild' },
    { name: 'Zoo Scout', icon: '🦁', earned: (counts.Zoo || 0) >= 3, hint: 'Find 3 zoo animals.', tone: 'zoo' },
    { name: 'Found Again', icon: '🔁', earned: repeat, hint: 'Find the same animal 3 times.', tone: 'loop' },
    { name: 'Handmade Helper', icon: '🎨', earned: handmade, hint: 'Publish a handmade animal.', tone: 'paint' },
    { name: 'Quiz Star', icon: '⭐', earned: found >= 3, hint: 'Unlock quiz play.', tone: 'star' }
  ];
}



function renderProfile() { return renderV3Profile(); }

function renderDiscover() {
  shell(`
    <section class="discover-stage">
      <div class="discover-visual-card">
        <div class="discover-icon-orb"><img src="./assets/nav/nav-camera.webp" alt="Camera"></div>
        <div>
          <p class="eyebrow">Discover animal</p>
          <h1>Take a photo of what you found.</h1>
          <p class="helper">Then tap the big animal picture that matches. A grown-up can help only when the animal is not in the journal.</p>
        </div>
      </div>
      <div class="camera-card visual-camera-card">
        <label class="photo-drop visual-photo-drop">
          <input id="discoverPhotoInput" type="file" accept="image/*" capture="environment">
          ${pendingPhoto ? `<img src="${pendingPhoto}" alt="Selected discovery photo">` : `<span class="camera-icon"><img src="./assets/nav/nav-camera.webp" alt=""></span><strong>Tap to take or choose photo</strong><small>Phone camera or photo library</small>`}
        </label>
        <div class="actions center visual-discover-actions">
          <button type="button" class="choose-animal-card" data-action="chooseAnimal" ${pendingPhoto ? '' : 'disabled'} aria-label="Choose animal">
            <span class="choose-icon"><img src="./assets/nav/nav-journal.webp" alt=""></span>
            <strong>Choose Animal</strong>
            <small>Match your photo</small>
          </button>
          ${pendingPhoto ? '<button type="button" class="retake-card" data-action="clearPhoto" aria-label="Retake or choose another photo"><span>↺</span><strong>Retake</strong></button>' : ''}
        </div>
      </div>
    </section>
  `);
}

function renderPicker(params = {}) {
  const mode = params.mode || 'discover';
  const selectedCategory = params.category || 'All';
  const initialSearch = params.search || '';
  const sourceMystery = mode === 'linkMystery' ? appState.mysteries.find(m => m.id === params.mysteryId) : null;
  const list = allAnimals();
  shell(`
    <section class="panel visual-picker-panel">
      <div class="section-head"><div><p class="eyebrow">Animal picker</p><h1>${mode === 'linkMystery' ? 'Link mystery to an animal' : 'What did you find?'}</h1></div><button type="button" class="btn ghost" data-route="${mode === 'linkMystery' ? 'parentArea' : 'discover'}" data-tab="mysteries">Back</button></div>
      ${sourceMystery ? `<div class="mystery-preview"><img src="${sourceMystery.photo}" alt="Mystery photo"><div><strong>Mystery photo</strong><p class="helper">Pick an existing animal to unlock later for the child.</p></div></div>` : ''}
      <div class="visual-search-bar"><span>🔎</span><input id="animalSearch" class="search-input" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Search animal..." value="${escapeHtml(initialSearch)}"></div>
      <div class="visual-filter-row" aria-label="Animal category filters">
        <button type="button" class="picker-filter ${selectedCategory === 'All' ? 'active' : ''}" data-picker-category="All"><img src="./assets/nav/nav-map.webp" alt=""><strong>All</strong></button>
        ${categoryCounts().map(c => `<button type="button" class="picker-filter ${selectedCategory === c.id ? 'active' : ''}" data-picker-category="${c.id}"><img src="${worldIconPath(c.id)}" alt=""><strong>${c.label}</strong></button>`).join('')}
      </div>
      <p id="pickerHint" class="picker-hint">Type freely or tap a picture filter. Tap an animal, then confirm before unlocking.</p>
      <div class="animal-grid picker-grid visual-picker-grid">${list.map(animal => animalCard(animal, { action: 'selectAnimal', compact: true })).join('')}${mode === 'discover' ? unknownAnimalCard() : ''}</div>
      <div id="pickerNoResults" class="empty-state picker-empty" hidden><strong>No matching animals.</strong><p>Tap the big question-mark card if the animal is not in the journal.</p></div>
    </section>
  `);
  attachPickerFilters();
}

function attachPickerFilters() {
  const searchInput = document.getElementById('animalSearch');
  const filterButtons = [...document.querySelectorAll('.picker-filter')];
  const noResults = document.getElementById('pickerNoResults');
  const cards = [...document.querySelectorAll('.picker-grid .animal-card')];
  const activeCategory = () => document.querySelector('.picker-filter.active')?.dataset.pickerCategory || 'All';
  const update = () => {
    const q = (searchInput?.value || '').trim().toLowerCase();
    const cat = activeCategory();
    let visible = 0;
    cards.forEach(card => {
      if (card.classList.contains('unknown-animal-card')) {
        card.hidden = false;
        card.classList.remove('is-hidden');
        return;
      }
      const matchesCategory = cat === 'All' || card.dataset.category === cat;
      const haystack = card.dataset.search || '';
      const animalName = card.dataset.name || '';
      const matchesSearch = !q || animalName.startsWith(q) || haystack.includes(q);
      const show = matchesCategory && matchesSearch;
      card.hidden = !show;
      card.classList.toggle('is-hidden', !show);
      if (show) visible += 1;
    });
    if (noResults) noResults.hidden = visible > 0;
    const hint = document.getElementById('pickerHint');
    if (hint) hint.textContent = visible ? `${visible} animal${visible === 1 ? '' : 's'} match. Tap one to confirm.` : 'No animals match yet. Tap the question-mark card if it is not in the journal.';
  };
  filterButtons.forEach(btn => btn.addEventListener('click', () => {
    filterButtons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    update();
  }));
  searchInput?.addEventListener('input', update);
  searchInput?.addEventListener('keyup', update);
  update();
}


function unknownAnimalCard() {
  return `<button type="button" class="animal-card unknown-animal-card compact picker-visible" data-action="mystery" data-category="All" data-name="" data-search="unknown mystery not found question animal">
    <div class="card-art unknown-art"><span class="unknown-big-question">?</span><span class="unknown-paw">🐾</span></div>
    <div class="card-meta"><strong>Not here?</strong><em>Ask grown-up</em></div>
  </button>`;
}

function categoryMysteryIcon(category) {
  const icons = { Pets: '🐾', Farm: '🌿', Bugs: '🔎', City: '🏙️', Wild: '🌲', Zoo: '🧭', Other: '✨' };
  return icons[category] || '?';
}

function animalCard(animal, options = {}) { return v3AnimalCard(animal, options); }

function renderJournal(category = 'All') { return renderV3Journal(category); }

function iconForValue(kind, value) {
  const v = String(value || '').toLowerCase();
  if (kind === 'size') {
    if (v.includes('tiny')) return '🔍';
    if (v.includes('small')) return '🐾';
    if (v.includes('medium')) return '🧭';
    if (v.includes('large')) return '🌟';
    if (v.includes('huge')) return '🗿';
    return '📏';
  }
  if (kind === 'skill') {
    if (v.includes('sky') || v.includes('air') || v.includes('flight')) return '🪽';
    if (v.includes('water')) return '💧';
    if (v.includes('tree') || v.includes('climb')) return '🌳';
    if (v.includes('soil') || v.includes('dig')) return '🪱';
    if (v.includes('jump')) return '↗️';
    return '👣';
  }
  if (kind === 'eats') {
    if (/nectar|flower/.test(v)) return '🌸';
    if (/seed|nut|acorn|grain/.test(v)) return '🌰';
    if (/grass|plant|leaf|leaves|hay|fruit/.test(v)) return '🌿';
    if (/insect|bug/.test(v)) return '🐞';
    if (/fish/.test(v)) return '🐟';
    if (/meat|animal/.test(v)) return '🍖';
    return '🥣';
  }
  if (kind === 'lives') {
    if (/home|house/.test(v)) return '🏠';
    if (/farm|field|barn/.test(v)) return '🌾';
    if (/city|park|yard|neighborhood/.test(v)) return '🏙️';
    if (/forest|wild|woods|jungle/.test(v)) return '🌲';
    if (/water|pond|river|ocean|aquarium/.test(v)) return '💧';
    if (/zoo/.test(v)) return '🧭';
    return '📍';
  }
  if (kind === 'class') {
    if (/mammal|canine|feline|rodent|bovine|equine|primate|bear/.test(v)) return '🐾';
    if (/bird/.test(v)) return '🪶';
    if (/reptile|crocodile|lizard|turtle/.test(v)) return '🦎';
    if (/fish/.test(v)) return '🐟';
    if (/insect/.test(v)) return '🐞';
    if (/amphibian/.test(v)) return '🐸';
    if (/arachnid|spider/.test(v)) return '🕷️';
    if (/mollusk|snail/.test(v)) return '🐚';
    return '🔬';
  }
  return '✨';
}

function attributeBadge(label, value, kind) {
  const clean = Array.isArray(value) ? value.join(', ') : String(value || 'Unknown');
  return `<div class="attribute-badge ${kind}"><span class="attribute-icon">${iconForValue(kind, clean)}</span><small>${escapeHtml(label)}</small><strong>${escapeHtml(clean)}</strong></div>`;
}

function imageAttributeBadge(label, value, kind, imagePath = '') {
  const clean = Array.isArray(value) ? value.join(', ') : String(value || 'Unknown');
  const media = imagePath ? `<img src="${escapeHtml(imagePath)}" alt="">` : `<span>${iconForValue(kind, clean)}</span>`;
  return `<div class="image-attribute-badge ${kind}">${media}<small>${escapeHtml(label)}</small><strong>${escapeHtml(clean)}</strong></div>`;
}


function funFactsFor(animal) {
  const facts = Array.isArray(animal.funFacts) ? animal.funFacts : asList(animal.funFacts);
  const fallback = animal.funFact ? [animal.funFact] : [];
  const list = [...facts, ...fallback].filter(Boolean);
  const unique = [];
  list.forEach(f => { if (!unique.includes(f)) unique.push(f); });
  return unique.slice(0, 2);
}

function foodEmoji(food) {
  const f = String(food || '').toLowerCase();
  if (/bamboo/.test(f)) return '🎍';
  if (/nectar|flower/.test(f)) return '🌸';
  if (/seed|grain/.test(f)) return '🌾';
  if (/nut|acorn/.test(f)) return '🌰';
  if (/fruit|berry|berries/.test(f)) return '🍎';
  if (/grass|hay/.test(f)) return '🌱';
  if (/plant|leaf|leaves|veggie|vegetable/.test(f)) return '🌿';
  if (/insect|bug|tiny animals/.test(f)) return '🐞';
  if (/fish/.test(f)) return '🐟';
  if (/meat|animal/.test(f)) return '🍖';
  if (/soil/.test(f)) return '🍂';
  return '🥣';
}

function sizePaws(size) {
  const s = String(size || '').toLowerCase();
  const count = s.includes('tiny') ? 1 : s.includes('small') ? 2 : s.includes('medium') ? 3 : s.includes('large') ? 4 : s.includes('huge') ? 5 : 3;
  return Array.from({ length: 5 }, (_, i) => `<span class="${i < count ? 'on' : ''}">●</span>`).join('');
}

function familyIcon(value) {
  const v = String(value || '').toLowerCase();
  if (/feline|cat|lion|tiger/.test(v)) return '🐱';
  if (/canine|dog|coyote/.test(v)) return '🐶';
  if (/rodent|capybara/.test(v)) return '🐹';
  if (/equine|horse|donkey|zebra/.test(v)) return '🐴';
  if (/bird/.test(v)) return '🪶';
  if (/bear/.test(v)) return '🐻';
  if (/reptile|lizard|crocodilian|turtle/.test(v)) return '🦎';
  if (/insect|bug/.test(v)) return '🐞';
  if (/frog|amphibian/.test(v)) return '🐸';
  if (/fish/.test(v)) return '🐟';
  if (/mollusk|snail/.test(v)) return '🐚';
  return '🐾';
}

function visualFactCards(animal, unlocked) {
  if (!unlocked) return `<div class="fun-facts-stack locked"><div class="fun-fact-card"><span>?</span><div><strong>Fun Facts</strong><p>Discover this animal to reveal two facts.</p></div></div></div>`;
  const facts = funFactsFor(animal);
  return `<div class="fun-facts-stack">
    ${facts.map((fact, index) => `<div class="fun-fact-card"><span>${index === 0 ? '💡' : '🔎'}</span><div><strong>Fun Fact ${index + 1}</strong><p>${escapeHtml(fact)}</p></div></div>`).join('')}
  </div>`;
}

function visualBadgeWall(animal) {
  const foods = asList(animal.eats);
  const homes = asList(animal.livesIn);
  const foodTokens = foods.length ? foods.map(food => `<span title="${escapeHtml(food)}">${foodEmoji(food)}</span>`).join('') : '<span>🥣</span>';
  const homeIcon = iconForValue('lives', homes.join(' '));
  const kindIcon = iconForValue('class', animal.animalClass || animal.familyGroup || 'Animal');
  const skillIcon = iconForValue('skill', animal.explorerSkill || 'Explorer');
  return `<div class="visual-badge-wall v202-badge-wall">
    <div class="image-attribute-badge world"><img src="${worldIconPath(animal.category)}" alt=""><small>World</small><strong>${escapeHtml(animal.category || 'Animal')}</strong></div>
    <div class="image-attribute-badge food-symbol-badge eats"><div class="food-symbol-row">${foodTokens}</div><small>Eats</small><strong>${escapeHtml(foods.join(' + ') || 'Food')}</strong></div>
    <div class="image-attribute-badge kind"><span>${kindIcon}</span><small>Kind</small><strong>${escapeHtml(animal.animalClass || 'Animal')}</strong></div>
    <div class="image-attribute-badge family"><span>${familyIcon(animal.familyGroup || animal.animalClass)}</span><small>Family</small><strong>${escapeHtml(animal.familyGroup || animal.animalClass || 'Animal')}</strong></div>
    <div class="image-attribute-badge home"><span>${homeIcon}</span><small>Home</small><strong>${escapeHtml(homes[0] || 'Place')}</strong></div>
    <div class="image-attribute-badge skill"><span>${skillIcon}</span><small>Skill</small><strong>${escapeHtml(animal.explorerSkill || 'Explorer')}</strong></div>
    <div class="image-attribute-badge size"><div class="size-paw-scale">${sizePaws(animal.size)}</div><small>Size</small><strong>${escapeHtml(animal.size || 'Unknown')}</strong></div>
  </div>`;
}

function lockedBadgeWall() {
  return `<div class="visual-badge-wall locked-badges v202-badge-wall">
    ${['World','Eats','Kind','Family','Home','Skill','Size'].map(label => `<div class="image-attribute-badge mystery"><span>?</span><small>${label}</small><strong>Unlock</strong></div>`).join('')}
  </div>`;
}

function visualFactGrid(animal) {
  return `<div class="attribute-grid">
    ${attributeBadge('Size', animal.size || 'Unknown', 'size')}
    ${attributeBadge('Explorer Skill', animal.explorerSkill || 'Explorer', 'skill')}
    ${attributeBadge('Eats', asList(animal.eats).join(', ') || 'Unknown', 'eats')}
    ${attributeBadge('Lives In', asList(animal.livesIn).join(', ') || 'Unknown', 'lives')}
    ${attributeBadge('Animal Type', animal.animalClass || 'Animal', 'class')}
    ${attributeBadge('Family', animal.familyGroup || animal.animalClass || 'Animal', 'class')}
  </div>`;
}

function lockedFactGrid() {
  return `<div class="attribute-grid locked-attributes">
    ${['Size', 'Explorer Skill', 'Eats', 'Lives In', 'Animal Type', 'Family'].map(label => `<div class="attribute-badge mystery"><span class="attribute-icon">?</span><small>${label}</small><strong>Unlock to learn</strong></div>`).join('')}
  </div>`;
}

function renderDetail(id) { return renderV3Detail(id); }

function learningRows(animal) {
  return `<div class="learning-rows">
    ${learningRow('🏠', 'Lives', asList(animal.livesIn).join(', ') || 'Unknown')}
    ${learningRow('🥣', 'Eats', asList(animal.eats).join(', ') || 'Unknown')}
    ${learningRow('🧭', 'Explorer Skill', animal.explorerSkill || 'Explorer')}
    ${learningRow('🐾', 'Category', animal.category || 'Animal')}
  </div>`;
}

function lockedLearningRows() {
  return `<div class="learning-rows locked-learning">
    ${learningRow('?', 'Lives', 'Unlock to learn')}
    ${learningRow('?', 'Eats', 'Unlock to learn')}
    ${learningRow('?', 'Explorer Skill', 'Unlock to learn')}
    ${learningRow('?', 'Category', 'Unlock to learn')}
  </div>`;
}

function learningRow(icon, label, value) {
  return `<div class="learning-row"><span>${escapeHtml(icon)}</span><strong>${escapeHtml(label)}</strong><em>${escapeHtml(value)}</em></div>`;
}

function formatDate(value) {
  if (!value) return 'Today';
  try { return new Date(value).toLocaleDateString(); } catch (_) { return String(value); }
}

function renderConfirmAnimal(params = {}) {
  const animal = getAnimal(params.selectedId || params.animalId || params.id);
  if (!animal) return setRoute('picker', params);
  const mode = params.mode || 'discover';
  const sourceMystery = mode === 'linkMystery' ? appState.mysteries.find(m => m.id === params.mysteryId) : null;
  const photo = sourceMystery?.photo || pendingPhoto;
  const backParams = { mode, category: params.category || 'All', search: params.search || '', mysteryId: params.mysteryId };
  shell(`
    <section class="confirm-card ${categoryClass(animal.category)}">
      <button type="button" class="back-btn" data-route="picker" data-mode="${escapeHtml(mode)}" data-category="${escapeHtml(backParams.category)}" data-search="${escapeHtml(backParams.search)}" data-mystery-id="${escapeHtml(params.mysteryId || '')}">← Back to choices</button>
      <div class="confirm-layout">
        <div class="confirm-photo">${photo ? `<img src="${photo}" alt="Discovery photo">` : '<span>Manual discovery</span>'}</div>
        <div class="confirm-animal">
          <p class="eyebrow">Confirm discovery</p>
          <h1>Is this a ${escapeHtml(animal.name)}?</h1>
          <div class="confirm-art">${imgMarkup(animal)}</div>
          <p class="helper">Confirm before unlocking so accidental taps do not change the journal.</p>
          <div class="confirm-choice-actions" aria-label="Confirm animal selection">
            <button type="button" class="choice-btn yes" data-action="confirmSelectedAnimal" data-id="${animal.id}" aria-label="Confirm and unlock"><span>✓</span><small>${mode === 'linkMystery' ? 'Link' : 'Unlock'}</small></button>
            <button type="button" class="choice-btn no" data-route="picker" data-mode="${escapeHtml(mode)}" data-category="${escapeHtml(backParams.category)}" data-search="${escapeHtml(backParams.search)}" data-mystery-id="${escapeHtml(params.mysteryId || '')}" aria-label="Go back and choose another"><span>×</span><small>Back</small></button>
          </div>
        </div>
      </div>
    </section>
  `);
}

function renderUnlock(params) {
  const animal = getAnimal(params.id);
  if (!animal) return setRoute('journal');
  shell(`
    <section class="unlock-card ${categoryClass(animal.category)}">
      <div class="sparkles">✦ ✨ ✦</div>
      <p class="eyebrow">${params.already ? 'Found again' : 'New card unlocked'}</p>
      <h1>${params.already ? `You found ${escapeHtml(animal.name)} again!` : `You discovered ${escapeHtml(animal.name)}!`}</h1>
      <div class="unlock-art">${imgMarkup(animal)}</div>
      <p class="helper">${escapeHtml(animal.funFact || 'A new animal friend joined your journal.')}</p>
      <div class="actions center"><button type="button" class="btn green" data-route="detail" data-id="${animal.id}">Open Card</button><button type="button" class="btn yellow" data-route="journal">Go to Journal</button></div>
    </section>
  `);
}

async function saveMystery() {
 if(!pendingPhoto||window.aqMysteryBusy)return;
 window.aqMysteryBusy=true;
 try{const mystery={id:uid('mystery'),photo:pendingPhoto,createdAt:new Date().toISOString(),status:'pending'};await transactState(s=>{s.mysteries.unshift(mystery);});pendingPhoto=null;pendingPhotoCapturedAt=null;setRoute('mysterySubmitted');}
 catch(error){console.error(error);toast('Mystery not saved. Your photo is still here. Try again.');}
 finally{window.aqMysteryBusy=false;}
}

function renderMysterySubmitted() {
  shell(`
    <section class="unlock-card mystery-card">
      <div class="sparkles">🔎 ✨ 🧭</div>
      <p class="eyebrow">Mystery discovery</p>
      <h1>This animal is not in the journal yet.</h1>
      <p class="helper">A grown-up can study the discovery, link it to an existing animal, or create a handmade card.</p>
      <div class="actions center"><button type="button" class="btn green" data-route="home">Back Home</button><button type="button" class="btn ghost" data-route="parent">Grown-up Review</button></div>
    </section>
  `);
}

function renderExplorerClub() { return renderLearningHub(); }

function badgeCard(badge) {
  return `<div class="badge-card explorer-medal-card ${badge.earned ? 'earned' : 'locked'} badge-tone-${escapeHtml(badge.tone || 'gold')}">
    <div class="badge-medal"><span>${badge.earned ? badge.icon : '?'}</span><i></i></div>
    <strong>${escapeHtml(badge.name)}</strong>
    <span>${badge.earned ? 'Earned!' : badge.hint || 'Keep exploring'}</span>
  </div>`;
}





function shuffle(array) {
  return [...array].sort(() => Math.random() - 0.5);
}

function renderParentGate() {
  if (parentUnlocked) return renderParentArea(routeParams.tab || 'overview');
  const a = Math.floor(Math.random() * 7) + 8;
  const b = Math.floor(Math.random() * 7) + 6;
  parentChallenge = { a, b, answer: a + b };
  shell(`
    <section class="panel gate-panel">
      <p class="eyebrow">Grown-up area</p>
      <h1>Grown-up check</h1>
      <p class="helper">${routeParams.tab==='feedback'?'A grown-up can share feedback about the child and parent experience. No message is sent by passing this check.':'Solve this to manage animal data, handmade cards, reset options, and exports.'}</p>
      <form class="form-card narrow" data-submit="parentGate">
        <label>What is ${a} + ${b}?<input name="answer" inputmode="numeric" autocomplete="off" required></label>
        <div class="actions"><button type="submit" class="btn green">${v3Icon('check')} ${routeParams.tab==='feedback'?'Continue to Feedback':'Enter Parent Area'}</button><button type="button" class="btn ghost" data-route="home">${v3Icon('back')} Back</button></div>
      </form>
    </section>
  `);
}

function renderParentArea(tab = 'overview') {
  if(!parentUnlocked)return setRoute('parent',{tab});
  const pending = pendingMysteries();
  const c = completion();
  const tabs = ['overview','feedback','guide','learning','mysteries','handmade','settings','data'];
  shell(`
    <section class="panel parent-panel-v203">
      <div class="section-head"><div><p class="eyebrow">Parent area</p><h1>Manage the local animal journal</h1></div><span class="version-pill">${APP_VERSION}</span></div>
      <div class="tabs parent-tabs-v203">
        ${tabs.map(t => `<button type="button" class="tab ${tab === t ? 'active' : ''}" data-route="parentArea" data-tab="${t}">${t === 'guide' ? 'Guide' : t[0].toUpperCase() + t.slice(1)}</button>`).join('')}
      </div>
      ${tab === 'overview' ? `<div class="dashboard-grid">
        <div class="dash-card"><strong>${c.found}/${c.total}</strong><span>Journal progress</span></div>
        <div class="dash-card"><strong>${pending.length}</strong><span>Pending mysteries</span></div>
        <div class="dash-card"><strong>${appState.customAnimals.length}</strong><span>Handmade animals</span></div>
        <div class="dash-card"><strong>${Object.keys(appState.discoveries).length}</strong><span>Discovered cards</span></div>
      </div>
      <div class="actions"><button type="button" class="btn blue icon-btn" data-route="parentArea" data-tab="feedback">${v3Icon('message')}<span>Share Feedback</span></button><button type="button" class="btn yellow icon-btn" data-route="parentArea" data-tab="guide"><span class="btn-icon">📘</span><span>How it Works</span></button><button type="button" class="btn yellow icon-btn" data-route="parentArea" data-tab="mysteries"><span class="btn-icon">❓</span><span>Review Mysteries</span></button><button type="button" class="btn purple icon-btn" data-route="handmade"><span class="btn-icon">🎨</span><span>Create Animal</span></button><button type="button" class="btn ghost icon-btn" data-action="manualUnlock"><span class="btn-icon">🔓</span><span>Manual Unlock</span></button></div>` : ''}
      ${tab === 'feedback' ? parentFeedbackMarkup() : ''}
      ${tab === 'guide' ? parentGuideMarkup() : ''}
      ${tab === 'learning' ? learningSummaryMarkup() : ''}
      ${tab === 'mysteries' ? mysteryListMarkup() : ''}
      ${tab === 'handmade' ? handmadeListMarkup() : ''}
      ${tab === 'settings' ? settingsMarkup() : ''}
      ${tab === 'data' ? dataCheckMarkup() : ''}
    </section>
  `);
}



function parentGuideMarkup() {
  const mailSubject = encodeURIComponent('[Little Explorer:Animal Quest App Feedback]');
  const mailBody = encodeURIComponent(`Hi Jose Maria,\n\nChild experience:\n- What did the child enjoy?\n- What confused them?\n- Did they want to explore outside?\n\nParent experience:\n- Was the purpose clear?\n- Was the app easy to use?\n- Any bugs or ideas?\n\nDevice/browser:\nApp version: ${APP_VERSION}\n`);
  return `<div class="parent-guide">
    <section class="guide-card purpose-card">
      <span class="guide-icon">🧭</span>
      <div><h2>Purpose</h2><p>I created this adventure as a father to help kids stay curious in the real world. The goal is not more screen time. The screen is only a tool: children notice an animal, take a photo, unlock a journal card, and learn from something they actually discovered.</p></div>
    </section>
    <section class="guide-card"><span class="guide-icon">📷</span><div><h2>How to use it</h2><p>Start with Discover. Let the child take or choose a photo. Then help them match the picture to an animal. The animal becomes a colorful sticker in the journal, while missing animals stay grey until found.</p></div></section>
    <section class="guide-card"><span class="guide-icon">❓</span><div><h2>When the animal is not listed</h2><p>Tap the big question-mark card. The photo becomes a mystery for a grown-up to review. You can link it to an existing animal or create a new handmade creature.</p></div></section>
    <section class="guide-card"><span class="guide-icon">🎨</span><div><h2>Create new creatures</h2><p>In Handmade Animal, add the animal name, category, kind, food, habitat, and cartoon image. The card is not shown to the child until it is ready, so the reveal still feels special.</p></div></section>
    <section class="guide-card"><span class="guide-icon">🔒</span><div><h2>Local and private</h2><p>The MVP works locally. Photos and progress stay on the device. There are no accounts, no social sharing, no online database, and no external API calls in this version.</p></div></section>
    <button class="btn blue icon-btn" data-route="parentArea" data-tab="feedback">${v3Icon('message')} Share Feedback</button>
  </div>`;
}

function parentFeedbackMarkup() {
 return `<section class="v305-feedback-page"><div class="v305-feedback-heading"><span>${v3Icon('message')}</span><div><p class="eyebrow">For the grown-ups</p><h2>Help us make exploring better.</h2><p>Tell us what worked for your child and for you.</p></div></div><button type="button" class="btn blue icon-btn" data-action="feedbackEmail">${v3Icon('message')} Open feedback email</button><p class="helper">You review and send the message in your email app. Nothing is sent automatically.</p><div class="v305-feedback-prompts"><article><h3>Your child's experience</h3><p>Could they understand the question and the buttons? What did they learn or enjoy?</p></article><article><h3>Your experience as a parent</h3><p>What felt useful, confusing, or frustrating? What would make exploring easier?</p></article></div><details class="v305-feedback-privacy"><summary>What is included? Privacy &amp; email</summary><p>The existing feedback address, app version, and question prompts are prefilled. No journal photos, names, discoveries, or backups are attached. Device details are optional for you to enter.</p><p>Email is not anonymous: sending reveals the email address you use. Please leave out children's names, locations, and private photos. No hosted feedback form is connected yet.</p></details><p class="helper">${APP_VERSION} &middot; An email app is needed to send. Your journal continues to work offline.</p></section>`;
}

function mysteryListMarkup() {
  const mysteries = pendingMysteries();
  if (!mysteries.length) return `<div class="empty-state"><strong>No mysteries waiting for review.</strong><p>Linked and published discoveries leave this list. Their surprise reveals remain available on Home.</p></div>`;
  return `<div class="list">${mysteries.map(m => `<article class="mystery-row"><img src="${m.photo}" alt="Mystery photo"><div><strong>Mystery discovery</strong><p class="helper">${formatDate(m.createdAt)} • ${escapeHtml(m.status||'pending')}</p><div class="actions"><button type="button" class="btn green icon-btn" data-action="linkMystery" data-id="${m.id}"><span class="btn-icon">🔗</span><span>Link Existing</span></button><button type="button" class="btn purple icon-btn" data-route="handmade" data-mystery="${m.id}"><span class="btn-icon">🎨</span><span>Create</span></button><button type="button" class="btn danger icon-btn" data-action="deleteMystery" data-id="${m.id}"><span class="btn-icon">🗑️</span><span>Delete</span></button></div></div></article>`).join('')}</div>`;
}



function handmadeListMarkup() {
  const custom = appState.customAnimals;
  return `<div class="actions"><button type="button" class="btn purple icon-btn" data-route="handmade"><span class="btn-icon">🎨</span><strong>Create Handmade</strong></button></div>${custom.length ? `<div class="animal-grid small-grid">${custom.map(a => animalCard(a, { compact: true })).join('')}</div>` : `<div class="empty-state"><strong>No handmade animals yet.</strong><p>Parents can create a custom card when the official list does not include the animal.</p></div>`}`;
}

function settingsMarkup() {
  return `<div class="settings-list">${deploymentControls()}${fullBackupControls()}
    <div class="setting-row"><div><strong>Install App</strong><p>Add this deployed PWA to a device.</p></div><button type="button" class="btn blue icon-btn" data-action="install"><span class="btn-icon">⬇️</span><span>${isStandalone() ? 'Installed' : 'Install'}</span></button></div>
    <div class="setting-row"><div><strong>Export metadata</strong><p>Exports profile, discoveries, handmade animal records, and settings as JSON. Photos are excluded from export.</p></div><button type="button" class="btn green icon-btn" data-action="export"><span class="btn-icon">📦</span><span>Export</span></button></div>
    <div class="setting-row"><div><strong>Delete saved app photos</strong><p>Removes low-resolution discovery and mystery photos stored by this app.</p></div><button type="button" class="btn danger icon-btn" data-action="deletePhotos"><span class="btn-icon">🗑️</span><span>Photos</span></button></div>
    <div class="setting-row"><div><strong>Reset discoveries</strong><p>Keeps animal data and handmade animals but locks all cards again.</p></div><button type="button" class="btn danger icon-btn" data-action="resetDiscoveries"><span class="btn-icon">🔄</span><span>Reset</span></button></div>
  </div>`;
}



function dataCheckMarkup() {
  const cats = categoryCounts();
  return `<div class="dashboard-grid">${cats.map(c => `<div class="dash-card"><strong>${c.total}</strong><span>${c.label} animals</span></div>`).join('')}</div>
    <div class="table-wrap"><table><thead><tr><th>Animal</th><th>Category</th><th>Image</th><th>Status</th></tr></thead><tbody>${allAnimals().map(a => `<tr><td>${escapeHtml(a.name)}</td><td>${escapeHtml(a.category)}</td><td>${escapeHtml(a.image || 'custom image')}</td><td>${isUnlocked(a.id) ? 'Unlocked' : 'Locked'}</td></tr>`).join('')}</tbody></table></div>`;
}

function renderHandmade(params = {}) {
  if(!parentUnlocked)return setRoute('parent');
  const sourceMystery = params.mystery ? appState.mysteries.find(m => m.id === params.mystery) : null;
  shell(`
    <section class="panel handmade-panel">
      <div class="section-head"><div><p class="eyebrow">Handmade animal</p><h1>Create a new animal card</h1><p class="helper">The card is published only when required details and a cartoon image are ready.</p></div><button type="button" class="btn ghost icon-btn" data-route="parentArea" data-tab="handmade"><span class="btn-icon">×</span><span>Cancel</span></button></div>
      ${sourceMystery ? `<div class="mystery-preview"><img src="${sourceMystery.photo}" alt="Mystery photo"><div><strong>Creating from mystery</strong><p class="helper">The child will see a reveal when this card is ready.</p></div></div>` : ''}
      <form class="form-card" data-submit="handmade" data-mystery="${params.mystery || ''}">
        <label>Name<input name="name" required placeholder="Example: Blue Backyard Bird"></label>
        <label>Category<select name="category" required>${CATEGORIES.filter(c => c.id !== 'Other').map(c => `<option value="${c.id}">${c.label}</option>`).join('')}<option value="Other">Special</option></select></label>
        <label>Animal type<input name="animalClass" required placeholder="Bird, Mammal, Reptile..."></label>
        <label>Family group<input name="familyGroup" placeholder="Feline, Canine, Rodent..."></label>
        <label>Size<select name="size" required><option>Tiny</option><option>Small</option><option>Medium</option><option>Large</option><option>Huge</option></select></label>
        <label>Explorer skill<input name="explorerSkill" required placeholder="Sky Explorer, Ground Explorer..."></label>
        <label>Eats<input name="eats" required placeholder="Seeds, insects, berries"></label>
        <label>Lives in<input name="livesIn" required placeholder="Trees, gardens, ponds"></label>
        <label class="full">Fun fact 1<textarea name="funFact" placeholder="One interesting fact about this animal."></textarea></label><label class="full">Fun fact 2<textarea name="funFact2" placeholder="Another fact to wonder about together."></textarea></label>
        <div class="ai-prompt-helper full"><div><strong>Need a cartoon?</strong><p class="helper">Fill in the details, then copy a prompt for an external AI image tool.</p></div><button type="button" class="btn blue icon-btn" data-action="copyAiPrompt"><span class="btn-icon">📋</span><span>Copy AI Prompt</span></button></div>
        <label class="full">Cartoon image<input id="handmadeImageInput" type="file" accept="image/*" required></label>
        <div id="handmadePreview" class="handmade-preview">${handmadeImageDraft ? `<img src="${handmadeImageDraft}" alt="Handmade animal preview">` : '<span>Upload a cartoon image before publishing.</span>'}</div>
        <button type="submit" class="btn green full icon-btn"><span class="btn-icon">✅</span><span>Publish Handmade Animal</span></button>
      </form>
    </section>
  `);
}



function renderReveal(id) {
  const reveal = appState.readyReveals.find(r => r.id === id) || appState.readyReveals[0];
  if (!reveal) return setRoute('home');
  const animal = getAnimal(reveal.animalId);
  if (!animal) return setRoute('home');
  shell(`
    <section class="unlock-card reveal-card ${categoryClass(animal.category)}">
      <div class="sparkles">✨ 🔎 ✨</div>
      <p class="eyebrow">New animal discovery</p>
      <h1>Your mystery animal has been studied!</h1>
      <div class="unlock-art">${imgMarkup(animal)}</div>
      <h2>${escapeHtml(animal.name)}</h2>
      <p class="helper">With your help, this animal can join the Animal Journal.</p>
      <div class="actions center"><button type="button" class="btn green" data-action="openReveal" data-id="${reveal.id}">Unlock Card</button><button type="button" class="btn ghost" data-route="home">Later</button></div>
    </section>
  `);
}

async function handleRoute(el) {
  const route = el.dataset.route;
  if (!route) return false;
  const params = {};
  if (el.dataset.id) params.id = el.dataset.id;
  if (el.dataset.category) params.category = el.dataset.category;
  if (el.dataset.tab) params.tab = el.dataset.tab;
  if (el.dataset.topic) params.topic = el.dataset.topic;
  if (el.dataset.mystery) params.mystery = el.dataset.mystery;
  if (el.dataset.mode) params.mode = el.dataset.mode;
  if (el.dataset.search) params.search = el.dataset.search;
  if (el.dataset.mysteryId) params.mysteryId = el.dataset.mysteryId;
  setRoute(route, params);
  return true;
}

// A physical double click must not activate a different control after rerendering.
// Keyboard/assistive clicks (detail 0) and ordinary taps are unaffected.
document.addEventListener('click', event => {
  if(event.detail>1&&event.target.closest('button,[data-action],[data-route]')) {
    event.preventDefault();event.stopImmediatePropagation();
  }
}, true);

document.addEventListener('click', async event => {
 try{
  const routeEl = event.target.closest('[data-route]');
  if (routeEl) {
    event.preventDefault();
    if (await handleRoute(routeEl)) return;
  }
  const actionEl = event.target.closest('[data-action]');
  if (!actionEl) return;
  event.preventDefault();
  const action = actionEl.dataset.action;
  const id = actionEl.dataset.id;
  if (action === 'install') return installApp();
  if (action === 'chooseAnimal') return setRoute('picker', { mode: 'discover' });
  if (action === 'clearPhoto') { pendingPhoto = null; pendingPhotoCapturedAt=null; return renderRoute(); }
  if (action === 'mystery') return await saveMystery();
  if (action === 'detail') return setRoute('detail', { id });
  if (action === 'selectAnimal') return selectAnimal(id);
  if (action === 'confirmAnimal') return await confirmAnimalSelection(id);
  if (action === 'confirmSelectedAnimal') return await confirmSelectedAnimal(id);
  
  
  if (action === 'copyAiPrompt') return copyAiPrompt(actionEl);
  
  if (action === 'manualUnlock') return setRoute('picker', { mode: 'manual' });
  if (action === 'linkMystery') return setRoute('picker', { mode: 'linkMystery', mysteryId: id });
  if (action === 'deleteMystery') return await deleteMystery(id);
  if (action === 'deleteDiscovery') return requestDeleteDiscovery(id);
  if (action === 'export') return await exportData();
  if (action === 'deletePhotos') return await deletePhotos();
  if (action === 'resetDiscoveries') return await resetDiscoveries();
  if (action === 'openReveal') return await openReveal(id);
  if (action === 'feedbackEmail') return openFeedbackEmail();
 }catch(error){console.error(error);toast('Not saved. The previous journal is unchanged. Try again.');}
});

async function selectAnimal(id) {
  const searchInput = document.getElementById('animalSearch');
  const activeFilter = document.querySelector('.picker-filter.active');
  setRoute('confirmAnimal', {
    animalId: id,
    mode: routeParams.mode || 'discover',
    mysteryId: routeParams.mysteryId || '',
    category: activeFilter?.dataset.pickerCategory || routeParams.category || 'All',
    search: searchInput?.value || routeParams.search || ''
  });
}

async function confirmSelectedAnimal(id) {
  return confirmAnimalSelection(id);
}

async function confirmAnimalSelection(id) {
  if (routeParams.mode === 'linkMystery') {
    if(!parentUnlocked)return setRoute('parent',{tab:'mysteries'});
    if(window.aqResolveBusy)return;
    const mystery=appState.mysteries.find(m=>m.id===routeParams.mysteryId);
    if(!mystery||mystery.status&&mystery.status!=='pending'){toast('This mystery is already resolved.');return setRoute('parentArea',{tab:'mysteries'});}
    if(!getAnimal(id))return toast('Choose an animal first.');
    window.aqResolveBusy=true;
    try{
      await transactState(s=>{const m=s.mysteries.find(x=>x.id===mystery.id);if(!m||(m.status&&m.status!=='pending'))throw Error('Mystery already resolved');
      m.status='ready_to_reveal';m.animalId=id;m.resolvedAt=new Date().toISOString();
      s.readyReveals.unshift({id:uid('reveal'),animalId:id,mysteryId:m.id,photo:m.photo,createdAt:m.createdAt||m.resolvedAt,source:'mystery-link'});});
      toast('Resolved! The surprise is ready on Home.');setRoute('parentArea',{tab:'mysteries'});
    }catch(error){console.error(error);toast('Not saved. The mystery is still waiting for review. Try again.');}
    finally{window.aqResolveBusy=false;}
    return;
  }
  if(routeParams.mode==='manual'&&!parentUnlocked)return setRoute('parent');
  await unlockAnimal(id,routeParams.mode==='manual'?null:pendingPhoto,routeParams.mode==='manual'?'manual':'photo');
}


document.addEventListener('change', async event => {
 try{
  if (event.target.id === 'discoverPhotoInput') {
    const file = event.target.files?.[0];
    if (!file) return;
    pendingPhoto = await compressImage(file, 960, 0.72);
    pendingPhotoCapturedAt = new Date().toISOString();
    renderRoute();
  }
  if (event.target.id === 'profileAvatarInput') {
    const file = event.target.files?.[0];
    if (!file) return;
    const name=event.target.closest('form')?.querySelector('[name="name"]')?.value || appState.profile?.name || '';
    const avatar = await compressImage(file, 480, 0.72);
    await transactState(s=>{s.profile={...(s.profile||{}),name,avatar};});
    renderRoute();
  }
  if (event.target.id === 'handmadeImageInput') {
    const file = event.target.files?.[0];
    if (!file) return;
    await receiveHandmadeImage(file);
  }
 }catch(error){console.error(error);toast('Not saved. The previous journal is unchanged. Try again.');}
});

document.addEventListener('submit', async event => {
 try{
  const form = event.target;
  const submitType = form.dataset.submit;
  if (!submitType) return;
  event.preventDefault();
  const formData = new FormData(form);
  if (submitType === 'profile') {
    await transactState(s=>{s.profile={...(s.profile||{}),name:String(formData.get('name')||'').trim(),favoriteAnimal:String(formData.get('favoriteAnimal')||'').trim()};});
    toast('Profile saved.');
    setRoute('home');
  }
  if (submitType === 'parentGate') {
    const answer = Number(formData.get('answer'));
    if (answer === parentChallenge?.answer) {
      parentUnlocked = true;
      const resume=takeParentReturnRoute();
      if(resume)setRoute(resume.route,resume.params);else setRoute('parentArea', {tab:routeParams.tab||'overview'});
    } else {
      toast('That answer did not work. Try again.');
      renderParentGate();
    }
  }
  if (submitType === 'handmade') {
    await submitHandmade(form, formData);
  }
 }catch(error){console.error(error);toast('Not saved. The previous journal is unchanged. Try again.');}
});

function openFeedbackEmail() {
  if(!parentUnlocked)return setRoute('parent',{tab:'feedback'});
  const subject = '[Little Explorer:Animal Quest App Feedback]';
  const body = [
    'Hi Jose,',
    '',
    'Here is feedback on Little Explorer: Animal Quest.',
    '',
    'Child experience:',
    '- What did the child enjoy?',
    '- What confused the child?',
    '- Could the child navigate without reading?',
    '',
    'Parent experience:',
    '- Was the purpose clear?',
    '- Was the app easy to use?',
    '- What would make it more useful for real-world exploration?',
    '',
    `App version: ${APP_VERSION}`,
    'Device/browser (optional): '
  ].join('\n');
  window.location.href = `mailto:josemariaherranmarco@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function aiImagePromptFromForm(form) {
  const data = new FormData(form);
  const name = String(data.get('name') || '').trim() || '[ANIMAL NAME PLACEHOLDER]';
  const category = String(data.get('category') || '').trim() || '[CATEGORY PLACEHOLDER]';
  const kind = String(data.get('animalClass') || '').trim() || '[ANIMAL KIND PLACEHOLDER]';
  const family = String(data.get('familyGroup') || '').trim() || '[FAMILY PLACEHOLDER]';
  const size = String(data.get('size') || '').trim() || '[SIZE PLACEHOLDER]';
  const skill = String(data.get('explorerSkill') || '').trim() || '[EXPLORER SKILL PLACEHOLDER]';
  const eats = String(data.get('eats') || '').trim() || '[FOOD DETAILS PLACEHOLDER]';
  const lives = String(data.get('livesIn') || '').trim() || '[HABITAT DETAILS PLACEHOLDER]';
  const fact1 = String(data.get('funFact') || '').trim();
  const fact2 = String(data.get('funFact2') || '').trim();
  return `Create a cartoon animal image for a children's app called Little Explorer: Animal Quest.\n\nAnimal name: ${name}\nCategory/world: ${category}\nAnimal kind: ${kind}\nAnimal family: ${family}\nSize: ${size}\nExplorer skill: ${skill}\nWhat it eats: ${eats}\nWhere it lives: ${lives}\nFun fact 1: ${fact1 || '[FUN FACT PLACEHOLDER]'}\nFun fact 2: ${fact2 || '[SECOND FUN FACT PLACEHOLDER]'}\n\nIf I provide a reference photo, use it only to understand the animal's shape, colors, and identifying traits. Do not copy any background or text from the reference image.\n\nStyle requirements: kawaii chibi animal character, cozy exploration field-journal style, full body centered, transparent background, 1024 x 1024 square canvas, friendly expressive eyes, soft rounded shapes, simplified anatomy, warm watercolor-like shading, slightly imperfect hand-inked outline, soft desaturated colors, top-left light source, non-threatening expression, collectible animal card style for kids ages 4 to 9.\n\nComposition requirements: one animal only, no scenery, no text, no logo, no hard shadow, no scary expression, no neon colors, enough padding around the animal, recognizable at small size. Export as PNG or WebP with transparent background.`;
}

async function copyTextToClipboard(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.left = '-9999px';
  document.body.appendChild(area);
  area.select();
  document.execCommand('copy');
  area.remove();
}

async function copyAiImagePrompt(button) {
  const form = button.closest('form') || document.querySelector('form[data-submit="handmade"]');
  if (!form) return toast('Open the handmade animal form first.');
  const prompt = aiImagePromptFromForm(form);
  try {
    await copyTextToClipboard(prompt);
    toast('AI image prompt copied.');
  } catch (_) {
    alert(prompt);
  }
}


function buildAiImagePrompt(form) {
  const fd = new FormData(form);
  const name = String(fd.get('name') || '').trim() || '[ANIMAL NAME PLACEHOLDER]';
  const category = String(fd.get('category') || '').trim() || '[CATEGORY PLACEHOLDER]';
  const animalClass = String(fd.get('animalClass') || '').trim() || '[ANIMAL KIND PLACEHOLDER]';
  const familyGroup = String(fd.get('familyGroup') || '').trim() || '[ANIMAL FAMILY PLACEHOLDER]';
  const size = String(fd.get('size') || '').trim() || '[SIZE PLACEHOLDER]';
  const skill = String(fd.get('explorerSkill') || '').trim() || '[EXPLORER SKILL PLACEHOLDER]';
  const eats = String(fd.get('eats') || '').trim() || '[FOOD PLACEHOLDER]';
  const livesIn = String(fd.get('livesIn') || '').trim() || '[HABITAT PLACEHOLDER]';
  const fact = String(fd.get('funFact') || '').trim() || '[FUN FACT PLACEHOLDER]';
  return `Create a kid-friendly animal card illustration and suggest missing card details for Little Explorer: Animal Quest.\n\nAnimal name: ${name}\nCategory/world: ${category}\nAnimal kind: ${animalClass}\nAnimal family: ${familyGroup}\nSize: ${size}\nExplorer skill: ${skill}\nEats: ${eats}\nLives in: ${livesIn}\nKnown fun fact: ${fact}\n\nImage request: create a full-body kawaii chibi animal character for a cozy children's real-world animal discovery app. Use soft rounded shapes, big friendly expressive eyes, simplified anatomy, gentle watercolor-style shading, slightly desaturated colors, subtle hand-inked linework, and a clear top-left light source. The animal should be warm, non-threatening, recognizable at small size, and feel like a collectible sticker/journal card. Use a transparent background, 1024 x 1024 square canvas, full body centered, 10-15% padding, no text, no scenery, no harsh shadows, no neon colors.\n\nAlso provide two short fun facts for ages 4-9 and suggest: animal kind, family group, foods, habitat, explorer skill, and size. If I provide a reference photo, use it only to identify the animal and key visual traits, not as a realistic photo style.`;
}

async function copyAiPrompt(button) {
  const form = button.closest('form');
  if (!form) return toast('Open the handmade form first.');
  const prompt = buildAiImagePrompt(form);
  try {
    await navigator.clipboard.writeText(prompt);
    toast('AI image prompt copied.');
  } catch (_) {
    const box = document.createElement('textarea');
    box.value = prompt;
    document.body.appendChild(box);
    box.select();
    try { document.execCommand('copy'); toast('AI image prompt copied.'); }
    catch (error) { alert(prompt); }
    box.remove();
  }
}

async function submitHandmade(form, formData) {
  if(!parentUnlocked)return setRoute('parent',{tab:'handmade'});
  if(window.aqResolveBusy)return;
  if (!handmadeImageDraft) return toast('Upload a cartoon image before publishing.');
  const mysteryId = form.dataset.mystery || '';
  const mystery = mysteryId ? appState.mysteries.find(m => m.id === mysteryId) : null;
  if(mysteryId&&(!mystery||(mystery.status&&mystery.status!=='pending'))){toast('This mystery is already resolved.');return setRoute('parentArea',{tab:'mysteries'});}
  const name = String(formData.get('name') || '').trim();
  if(!name)return toast('Add an animal name.');
  const animal = {
    id: `custom-${slugify(name)}-${Date.now().toString(36).slice(-4)}`,
    name,
    category: String(formData.get('category') || 'Other'),
    image: handmadeImageDraft,
    size: String(formData.get('size') || 'Small'),
    animalClass: String(formData.get('animalClass') || 'Animal'),
    familyGroup: String(formData.get('familyGroup') || ''),
    explorerSkill: String(formData.get('explorerSkill') || 'Explorer'),
    eats: asList(formData.get('eats')),
    livesIn: asList(formData.get('livesIn')),
    funFact: String(formData.get('funFact') || 'A special animal discovered by your family.'),
    funFacts: [String(formData.get('funFact') || '').trim(), String(formData.get('funFact2') || '').trim()].filter(Boolean),
    isBaseline: false,
    isCustom: true,
    published: true,
    createdAt: new Date().toISOString()
  };
  const oldCustom=[...appState.customAnimals],oldReveals=[...appState.readyReveals],oldMystery=mystery?JSON.parse(JSON.stringify(mystery)):null;
  window.aqResolveBusy=true;
  try{
    appState.customAnimals.unshift(animal);
    appState.readyReveals.unshift({id:uid('reveal'),animalId:animal.id,mysteryId:mystery?.id||null,photo:mystery?.photo||null,createdAt:mystery?.createdAt||new Date().toISOString(),source:'custom'});
    if(mystery){mystery.status='ready_to_reveal';mystery.animalId=animal.id;mystery.resolvedAt=new Date().toISOString();}
    await saveState();handmadeImageDraft=null;
    toast('Handmade card is ready to reveal.');setRoute('parentArea',{tab:mystery?'mysteries':'handmade'});
  }catch(error){
    appState.customAnimals=oldCustom;appState.readyReveals=oldReveals;
    if(mystery){Object.keys(mystery).forEach(k=>delete mystery[k]);Object.assign(mystery,oldMystery);}
    console.error(error);toast('Not saved. Your image and mystery are unchanged. Try publishing again.');
  }finally{window.aqResolveBusy=false;}
}

async function deleteDiscovery(id) { return requestDeleteDiscovery(id);
}

async function deleteMystery(id) {
 if(!parentUnlocked)return setRoute('parent');
 if(!confirm('Delete this mystery discovery?'))return;
 await transactState(s=>{s.mysteries=s.mysteries.filter(m=>m.id!==id);});renderRoute();
}

async function exportData() {
  const c = completion();
  const exportObject = {
    app: 'Little Explorer: Animal Quest',
    version: APP_VERSION,
    exportedAt: new Date().toISOString(),
    profile: appState.profile ? { ...appState.profile, avatar: appState.profile.avatar ? '[not exported]' : null } : null,
    settings: appState.settings,
    favorites: appState.favorites,
    companionId: appState.companionId,
    preferences: appState.preferences,
    learning: appState.learning,
    quizWins: Number(appState.quizWins || 0),
    completion: c,
    discoveries: Object.values(appState.discoveries).map(d => ({ ...d, latestPhoto: d.latestPhoto ? '[not exported]' : null })),
    customAnimals: appState.customAnimals.map(a => ({ ...a, image: a.image ? '[not exported]' : null })),
    mysteries: appState.mysteries.map(m => ({ ...m, photo: m.photo ? '[not exported]' : null }))
  };
  const blob = new Blob([JSON.stringify(exportObject, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `animal-quest-export-${new Date().toISOString().slice(0,10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function deletePhotos() {
 if(!parentUnlocked)return setRoute('parent');
 if(!confirm('Delete saved app photos? Animal cards and counts will remain.'))return;
 await transactState(s=>{Object.values(s.discoveries).forEach(d=>{d.latestPhoto=null;});s.mysteries.forEach(m=>{m.photo=null;});s.readyReveals.forEach(r=>{r.photo=null;});});
 toast('Saved app photos deleted.');renderRoute();
}

async function resetDiscoveries() {
 if(!parentUnlocked)return setRoute('parent');
 if(!confirm('Reset all discovered animals? This locks the journal again.'))return;
 await transactState(s=>{s.discoveries={};s.favorites=[];s.companionId=null;s.readyReveals=[];s.learning.currentRound=null;});
 learningRound=null;toast('Discoveries reset.');setRoute('home');
}

async function installApp() {
  if (deferredInstallPrompt && !isStandalone()) {
    const event = deferredInstallPrompt; deferredInstallPrompt = null;
    await event.prompt(); await event.userChoice; return;
  }
  return v3InstallHelp();
}

async function compressImage(file, maxSize = 640, quality = 0.7) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        let dataUrl;
        try { dataUrl = canvas.toDataURL('image/webp', quality); }
        catch (_) { dataUrl = canvas.toDataURL('image/jpeg', quality); }
        resolve(dataUrl);
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function toast(message) {
  const old = document.querySelector('.toast');
  if (old) old.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

async function init() {
  try {
    app.innerHTML='<div class="loading"><div class="loader"></div><h1>Opening your animal journal...</h1></div>';
    db=await openDb(); animals=await loadAnimals();
    const previous=await dbGet(STATE_KEY);
    if(previous && previous.schemaVersion!==3 && !await dbGet('animalQuestState-pre-v3-backup')) {
      try {await dbSet('animalQuestState-pre-v3-backup',previous);} catch(e){console.warn('Could not create internal migration snapshot.',e);}
    }
    appState=normalizeLoadedState(previous);
    establishCommittedJournal(appState);
    const savedRound=appState.learning.currentRound;
    if(savedRound&&savedRound.options?.every(id=>!!getAnimal(id))&&savedRound.answers?.every(id=>savedRound.options.includes(id))&&savedRound.concept){learningRound=cloneJournal(savedRound);learningSession=cloneJournal(appState.learning.session);}
    renderRoute();
    setupServiceWorker().catch(error=>console.warn('Offline setup unavailable:',error));
  } catch(error) {
    app.innerHTML=`<div class="fatal"><h1>Your journal could not open.</h1><p>${escapeHtml(error.message)}</p><p>Use the included local server. Do not clear storage before making a backup.</p></div>`;
  }
}

// Boot runs after the v3 visual and learning modules have loaded.

