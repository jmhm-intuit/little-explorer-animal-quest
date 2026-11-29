/* v3.08: pure, local-only play allowance. No timers, calendar resets or rewards.
   Questions count once on a final result, independently of accuracy. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AQPlayLimits=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const DEFAULT_QUESTIONS=10,MAX_QUESTIONS=200,MAX_BONUS=10000;
 function integer(value,fallback,min,max){return typeof value==='number'&&Number.isSafeInteger(value)&&value>=min&&value<=max?value:fallback;}
 function normalize(raw){
  const r=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
  const ids=Array.isArray(r.countedRoundIds)?[...new Set(r.countedRoundIds.filter(x=>typeof x==='string'&&x.length>0&&x.length<180))].slice(-512):[];
  return {schemaVersion:1,enabled:r.enabled===true,questions:integer(r.questions,DEFAULT_QUESTIONS,1,MAX_QUESTIONS),bonus:integer(r.bonus,0,0,MAX_BONUS),completed:Math.max(integer(r.completed,0,0,1000000),ids.length),sessionId:typeof r.sessionId==='string'&&r.sessionId.length<180?r.sessionId:'play-initial',countedRoundIds:ids,startedAt:typeof r.startedAt==='string'?r.startedAt:null,reachedAt:typeof r.reachedAt==='string'?r.reachedAt:null,updatedAt:typeof r.updatedAt==='string'?r.updatedAt:null};
 }
 function status(raw){const c=normalize(raw),limit=c.questions+c.bonus;return {...c,limit,remaining:c.enabled?Math.max(0,limit-c.completed):null,reached:c.enabled&&c.completed>=limit};}
 function count(raw,round,now){
  const c=normalize(raw);
  if(!round||round.final!==true||typeof round.id!=='string'||!round.id)throw Error('Only completed questions can use an allowance.');
  if(round.playSessionId&&round.playSessionId!==c.sessionId)throw Error('This question belongs to a previous play adventure.');
  if(c.countedRoundIds.includes(round.id))return c;
  if(status(c).reached)throw Error('The play allowance has already been reached.');
  c.completed+=1;c.countedRoundIds=[...c.countedRoundIds,round.id].slice(-512);c.startedAt=c.startedAt||now;c.updatedAt=now;
  if(status(c).reached)c.reachedAt=c.reachedAt||now;
  return c;
 }
 function validQuestions(value){if(!Number.isInteger(value)||value<1||value>MAX_QUESTIONS)throw Error('Choose a whole number from 1 to '+MAX_QUESTIONS+'.');return value;}
 function configure(raw,{enabled,questions},now){
  const c=normalize(raw);c.enabled=enabled===true;c.questions=validQuestions(questions);c.bonus=0;c.updatedAt=now;
  c.reachedAt=status(c).reached?(c.reachedAt||now):null;return c;
 }
 function extend(raw,amount,now){
  const c=normalize(raw);validQuestions(amount);if(!c.enabled)throw Error('There is no question cap to extend.');
  // Give genuinely additional room even after a parent has lowered a cap.
  const target=Math.max(c.questions+c.bonus,c.completed)+amount;
  if(target-c.questions>MAX_BONUS)throw Error('Start a fresh adventure instead.');
  c.bonus=target-c.questions;c.reachedAt=null;c.updatedAt=now;return c;
 }
 function disable(raw,now){const c=normalize(raw);c.enabled=false;c.reachedAt=null;c.updatedAt=now;return c;}
 function restart(raw,id,now){
  if(typeof id!=='string'||!id)throw Error('A new adventure needs an ID.');
  const c=normalize(raw);return {...c,sessionId:id,completed:0,bonus:0,countedRoundIds:[],startedAt:now,reachedAt:null,updatedAt:now};
 }
 return Object.freeze({DEFAULT_QUESTIONS,MAX_QUESTIONS,normalize,status,count,configure,extend,disable,restart});
});
