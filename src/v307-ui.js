/* v3.07 shared animal-card meanings and neutral, code-rendered feeding dish. */
function descriptiveSize(a){
 const d=a?.traits?.size?.display;
 if(d&&Array.isArray(d.bands))return d;
 return {mode:a?.size?'example':'unknown',bands:[{Tiny:'tiny',Small:'small',Medium:'medium',Large:'big',Huge:'huge'}[a?.size]].filter(Boolean),note:a?.size?'A parent-provided illustrated size guide.':'A grown-up can add size information to this card.'};
}
function sizeOverviewMarkup(activeBand,guide='boy'){
 const selected=Array.isArray(activeBand)?activeBand:activeBand?[activeBand]:[];
 return `<figure class="v306-size-overview" role="img" aria-label="Size groups from Tiny to Huge. ${E(selected.length?selected.join(' to ')+' highlighted':'Size information not yet added')}. Same explorer reference; a schematic, not a ruler."><div class="v306-size-landscape"><div class="v306-person-reference"><div class="v306-size-column"><img src="./assets/v304/characters/explorer-${guide==='girl'?'girl':'boy'}.webp" alt=""></div><small>Explorer</small></div>${SIZE_BANDS.map(b=>`<div class="v306-size-cell ${selected.includes(b)?'is-target':''} band-${b}" data-size-band="${b}"><span class="v306-size-pointer" aria-hidden="true">${selected.includes(b)?'&#9660;':''}</span><div class="v306-size-column"><span class="v306-size-block" aria-hidden="true"></span>${b==='tiny'?'<span class="v306-tiny-inset" aria-hidden="true"><i></i></span><span class="v306-tiny-link" aria-hidden="true"></span>':''}</div><strong>${b[0].toUpperCase()+b.slice(1)}</strong></div>`).join('')}</div></figure>`;
}
function sizeCardMarkup(a){
 const d=descriptiveSize(a),m=a.adultMeasurement;
 return `<h2>${d.mode==='range'?'Different sizes, same animal':'Size at a glance'}</h2><div class="v307-size-animal">${miniAnimal(a.id)}<strong>${d.mode==='range'?'Small to big':E(d.label||a.size||'Size to explore')}</strong></div>${d.bands.length?sizeOverviewMarkup(d.bands,learningSession.guide||'boy'):`<p>${E(d.note)}</p>`}<p>${E(d.note)}</p><details class="v306-data-note"><summary>Grown-up size note</summary><p>${E(a.traits?.size?.note||a.sizeLearning?.note||'This size is an illustrated guide, not a measurement.')}</p>${m?`<p>${E(m.example)}: ${E(m.minCm)}-${E(m.maxCm)} cm, ${E(m.measure)}. This is not a measurement of your discovery.</p>`:''}<p>The explorer stays fixed. The chart shows our journal groups, not exact height, length, or weight. ${isSizeAssessmentAnimal(a.id)?'This reviewed journal example may appear in size practice.':'This broad example stays out of scored size questions.'}</p></details>`;
}
function isSizeAssessmentAnimal(id,band=null){const a=getAnimal(id),s=a?.traits?.size?.assessment;return !!a&&a.isBaseline!==false&&s?.state==='journal-band'&&SIZE_BANDS.includes(s.band)&&(!band||band===s.band);}
function feedingCue(icon,label='',cls=''){
 if(icon==='food-nectar')return `<span class="v306-nectar-cue ${cls}" role="img" aria-label="Nectar in a flower, a drink">${v3Asset(icon)}</span>`;
 // A reusable CSS dish, not a raster illustration: no paw branding, cutlery,
 // baked-in text, surrounding haze, or extra downloaded asset.
 return `<span class="v306-feeding-cue v307-food-dish ${cls}" role="img" aria-label="${E(label||'Food')} in a dish: who eats this?"><span class="v307-dish-base" aria-hidden="true"><i></i></span><span class="v306-food-in-bowl">${v3Asset(icon)}</span></span>`;
}
function habitatAsset(home){
 const s=String(home).toLowerCase();
 if(/arctic|snow|ice|polar/.test(s))return 'habitat-snow-ice';
 if(/coast|shore|tide|estuar/.test(s))return 'habitat-coast';
 if(/garden|flower/.test(s))return /flower/.test(s)?'food-nectar':'habitat-grassland';
 if(/farm/.test(s))return 'habitat-farm';
 if(/river|wetland/.test(s))return 'habitat-river';
 if(/pond|water|wet place/.test(s))return 'habitat-pond';
 if(/forest/.test(s))return 'habitat-forest';
 if(/grass|field|hill/.test(s))return 'habitat-grassland';
 if(/under rock|soil|damp/.test(s))return 'habitat-soil';
 if(/rock|wall/.test(s))return 'habitat-coast';
 if(/tree|leaves/.test(s))return 'habitat-tree';
 if(/cit|park|sidewalk|neighbor/.test(s))return 'habitat-city-park';
 if(/home|corner/.test(s))return 'habitat-home';return 'topic-habitat';
}
const V307_GROUP_LABELS={mammal:'Mammals',bird:'Birds',reptile:'Reptiles',amphibian:'Amphibians',fish:'Fish',insect:'Insects',arachnid:'Arachnids',crustacean:'Crustaceans',mollusk:'Mollusks',annelid:'Segmented worms'};
const V307_RELATIVE_LABELS={canine:'Dog family',feline:'Cat family',equine:'Horse family',bear:'Bear family',lagomorph:'Rabbit relatives',rodent:'Rodents',caprine:'Goat and sheep relatives'};
function relativeGroup(a){
 const q=a.traits?.classification;
 if(!q)return {label:a.animalClass||'Animal group',ids:[a.id],relation:false};
 const relation=Object.hasOwn(V307_RELATIVE_LABELS,q.relatedGroupId),field=relation?'relatedGroupId':'groupId';
 const ids=allAnimals().filter(x=>x.traits?.classification?.[field]===q[field]).map(x=>x.id);
 return {label:relation?V307_RELATIVE_LABELS[q.relatedGroupId]:(V307_GROUP_LABELS[q.groupId]||'Animal group'),ids:ids.length?ids:[a.id],relation:relation&&!['rodent','lagomorph'].includes(q.relatedGroupId)};
}
function showAnimalExplanation(id,topic){
 const a=getAnimal(id);if(!a||!isUnlocked(id))return;
 let detail='';
 if(topic==='size')detail=sizeCardMarkup(a);
 if(topic==='food')detail=`<h2>Foods for ${E(a.name)}</h2>${reviewedFoodTokens(cardFoods(a))}<p>Examples of foods, not a complete diet. Observe wild animals; do not feed them.</p>`;
 if(topic==='habitat')detail=`<h2>Places for ${E(a.name)}</h2>${visualTokens(cardHabitats(a))}<p>An animal can use more than one kind of place.</p>`;
 if(topic==='family'){const g=relativeGroup(a);detail=`<h2>${E(g.label)}</h2><div class="v3-relatives-strip">${g.ids.filter(x=>x===id||isUnlocked(x)).slice(0,5).map(x=>miniAnimal(x)).join('')}</div><p>${g.relation?'Related kinds of animals, not parents and babies in one household.':'A broad group of animals, not necessarily close relatives.'}</p>`;}
 openV3Dialog(`<div class="v307-animal-explain">${detail}<div class="actions"><button class="btn ghost" data-v3="close-dialog">${v3Icon('back')} Back to ${E(a.name)}</button><button class="btn green" data-v307="play-topic" data-topic="${E(topic)}">${v3Icon('arrow')} Play this topic</button></div></div>`,'Explore '+a.name);
}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-v307="play-topic"]');if(!b)return;e.preventDefault();closeV3Dialog();try{learningSession={completed:0,concepts:[],guide:learningSession.guide||'boy'};await startLearning(b.dataset.topic);}catch(error){console.error(error);toast('The question could not be saved. Try again.');}});
// Shared trait values feed the card as well as the quiz. The short names are
// interface vocabulary, not a second set of animal membership lists.
const V307_FOOD_TOKENS={
 'plants':['Plants','food-plants'],'grass-hay':['Grass / hay','food-grass-hay'],'seeds-grains':['Seeds / grains','food-seeds-grains'],
 'nuts':['Nuts','food-nuts'],'fruit':['Fruit','food-fruit'],'nectar':['Nectar','food-nectar'],'insects':['Insects','food-insects'],
 'fish':['Fish','food-fish'],'meat':['Meat','food-meat'],'bamboo':['Bamboo','food-bamboo'],'leaf-litter':['Decaying leaves','food-leaf-litter'],
 'fish-feed':['Fish food','food-fish-feed'],'shellfish':['Small sea animals','food-shellfish'],'small-mammals':['Small mammals','food-small-mammals']
};
function cardFoods(a){
 if(!a.traits?.food)return asList(a.eats).map(label=>({label,icon:foodAsset(label)}));
 return a.traits.food.includes.map(v=>V307_FOOD_TOKENS[v]).filter(Boolean).map(([label,icon])=>({label,icon}));
}
// Place token artwork stays separate from catalog membership. A flower garden
// is not a house and generic rocks do not imply a coastline.
const previousHabitatAsset=habitatAsset;
habitatAsset=function(home){const s=String(home).toLowerCase();if(/garden/.test(s))return 'habitat-garden-cue';if(/^(rocks|walls)$/.test(s))return 'habitat-rocks-cue';return previousHabitatAsset(home);};
const previousV3Asset=v3Asset;
v3Asset=function(id,cls='',alt=''){
 if(id==='habitat-garden-cue')return `<span class="v3-art v307-garden-cue ${cls}" role="img" aria-label="${E(alt||'A flower garden')}">${previousV3Asset('food-plants')}${previousV3Asset('food-nectar')}</span>`;
 if(id==='habitat-rocks-cue')return `<span class="v3-art v307-rocks-cue ${cls}" role="img" aria-label="${E(alt||'Rocks and ground')}"><i></i><i></i><i></i></span>`;
 return previousV3Asset(id,cls,alt);
};
const V307_HOME_TOKENS={home:['Homes','habitat-home'],garden:['Gardens','habitat-garden-cue'],farm:['Farms','habitat-farm'],grassland:['Grasslands / fields','habitat-grassland'],park:['Parks','habitat-city-park'],city:['Neighborhoods','habitat-city-park'],rocky:['Rocks / walls','habitat-rocks-cue'],tree:['Trees','habitat-tree'],forest:['Forests','habitat-forest'],freshwater:['Fresh water','habitat-pond'],water:['Water','habitat-pond'],polar:['Snow / ice','habitat-snow-ice'],coast:['Coasts / shores','habitat-coast'],soil:['Soil / damp ground','habitat-soil']};
function cardHabitats(a){
 if(!a.traits?.habitat)return asList(a.livesIn).filter(h=>h!=='Zoos'&&h!=='Land').map(label=>({label,icon:habitatAsset(label)}));
 return a.traits.habitat.includes.map(id=>{const t=V307_HOME_TOKENS[id];if(!t)return null;if(id==='freshwater'&&asList(a.livesIn).some(h=>/river/i.test(h)))return {label:'Rivers',icon:'habitat-river'};return {label:t[0],icon:t[1]};}).filter(Boolean);
}
