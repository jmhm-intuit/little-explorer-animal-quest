/* v3.06: clear concept cues, single size overview, neutral answer-count guidance.
   All art is bundled. No new storage keys, network services, or discovery side effects. */
function sizeOverviewMarkup(activeBand,guide='boy') {
 const chosen=SIZE_BANDS.includes(activeBand)?activeBand:null;
 return `<figure class="v306-size-overview" role="img" aria-label="Size groups from Tiny to Huge. ${chosen?chosen+' is highlighted.':'No scored size group assigned.'} One fixed explorer reference; not a measuring ruler.">
 <div class="v306-size-landscape"><div class="v306-person-reference"><div class="v306-size-column"><img src="./assets/v304/characters/explorer-${guide==='girl'?'girl':'boy'}.webp" alt=""></div><small>Explorer</small></div>
 ${SIZE_BANDS.map(b=>`<div class="v306-size-cell ${b===chosen?'is-target':''} band-${b}" data-size-band="${b}"><span class="v306-size-pointer" aria-hidden="true">${b===chosen?'&#9660;':''}</span><div class="v306-size-column"><span class="v306-size-block" aria-hidden="true"></span>${b==='tiny'?'<span class="v306-tiny-inset" aria-hidden="true"><i></i></span><span class="v306-tiny-link" aria-hidden="true"></span>':''}</div><strong>${b[0].toUpperCase()+b.slice(1)}</strong></div>`).join('')}
 </div></figure>`;
}
function feedingCue(icon,label='',cls='') {
 if(icon==='food-nectar')return `<span class="v306-nectar-cue ${cls}" role="img" aria-label="${E(label||'Nectar in a flower, a drink')}">${v3Asset(icon)}</span>`;
 return `<span class="v306-feeding-cue ${cls}" role="img" aria-label="${E(label||'Food')} in a feeding bowl; find who eats it"><img class="v306-bowl" src="./assets/v306/feeding-bowl.webp" alt=""><span class="v306-food-in-bowl">${v3Asset(icon)}</span></span>`;
}
function reviewedGroupCue(c,forHelp=false) {
 if(c.id==='group-mammals')return `<div class="v306-group-clue">${v3Asset('mammal-babies-milk')}<strong>Babies drink mother's milk</strong></div>`;
 if(c.id==='group-birds')return `<div class="v306-group-clue">${v3Asset('bird-feather-eggs')}<strong>Feathers + eggs</strong></div>`;
 if(c.id==='group-reptiles')return `<div class="v306-group-clue">${v3Asset(forHelp?'reptile-scales-egg':'feature-scales')}<strong>${forHelp?'Scales; some lay eggs':'Scaly skin'}</strong></div>`;
 return `<div class="v306-group-clue">${v3Asset(c.icon)}<strong>${E(c.cueLabel||c.title)}</strong></div>`;
}
function isSizeAssessmentAnimal(id,band=null) {
 const a=getAnimal(id),s=a?.sizeLearning;
 return !!a&&a.isBaseline!==false&&s?.eligible===true&&SIZE_BANDS.includes(s.band)&&(!band||s.band===band);
}
function reviewedFoodTokens(tokens){
 return `<div class="v3-visual-tokens v306-food-tokens">${tokens.map(t=>`<div>${feedingCue(t.icon,t.label)}<span>${E(t.label)}</span></div>`).join('')}</div>`;
}
