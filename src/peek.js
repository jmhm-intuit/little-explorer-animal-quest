/* Ephemeral image preview only. This module never calls a save/discovery API. */
let animalPeek=null,peekTimer=null,peekAutoTimer=null,peekSuppress=null;
function endAnimalPeek(){
 clearTimeout(peekTimer);clearTimeout(peekAutoTimer);
 if(animalPeek?.revealed){peekSuppress={element:animalPeek.el,until:performance.now()+800};}
 document.querySelectorAll('.v307-peeking').forEach(el=>el.classList.remove('v307-peeking'));
 document.querySelectorAll('[data-peek-toggle]').forEach(el=>el.setAttribute('aria-pressed','false'));
 animalPeek=null;
}
function showAnimalPeek(){
 const q=animalPeek;if(!q||!q.el.isConnected||isUnlocked(q.id))return;
 q.el.classList.add('v307-peeking');q.revealed=true;
}
document.addEventListener('pointerdown',e=>{
 const el=e.target.closest('[data-peek-id]');if(!el||isUnlocked(el.dataset.peekId)||e.button!==0)return;
 if(el.matches('button')&&!e.target.closest('.v3-sticker-art'))return;
 endAnimalPeek();animalPeek={el,id:el.dataset.peekId,x:e.clientX,y:e.clientY,pointerId:e.pointerId,revealed:false};
 peekTimer=setTimeout(showAnimalPeek,280);
},{passive:true});
document.addEventListener('pointermove',e=>{
 const q=animalPeek;if(!q||q.pointerId!==e.pointerId)return;
 const r=q.el.getBoundingClientRect();
 if(Math.hypot(e.clientX-q.x,e.clientY-q.y)>12||e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)endAnimalPeek();
},{passive:true});
for(const event of ['pointerup','pointercancel'])document.addEventListener(event,endAnimalPeek,{passive:true});
document.addEventListener('contextmenu',e=>{if(e.target.closest('[data-peek-id]'))e.preventDefault();});
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-peek-id]');
 if(el&&peekSuppress?.element===el&&performance.now()<peekSuppress.until){e.preventDefault();e.stopImmediatePropagation();return;}
 const b=e.target.closest('[data-peek-toggle]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();
 if(animalPeek?.revealed){endAnimalPeek();return;}
 const scene=document.querySelector('.v3-detail-scene[data-peek-id]');if(!scene)return;
 animalPeek={el:scene,id:scene.dataset.peekId,revealed:false};showAnimalPeek();b.setAttribute('aria-pressed','true');peekAutoTimer=setTimeout(endAnimalPeek,4000);
},true);
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')return endAnimalPeek();
 const el=e.target.closest('[data-peek-id]');if(!el||e.key!==' '||e.repeat)return;
 e.preventDefault();endAnimalPeek();animalPeek={el,id:el.dataset.peekId,revealed:false};showAnimalPeek();
});
document.addEventListener('keyup',e=>{if(e.key===' '&&animalPeek){e.preventDefault();endAnimalPeek();}});
document.addEventListener('focusout',e=>{if(e.target.closest('[data-peek-id]'))endAnimalPeek();});
document.addEventListener('scroll',endAnimalPeek,{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)endAnimalPeek();});
window.addEventListener('blur',endAnimalPeek);window.addEventListener('pagehide',endAnimalPeek);
