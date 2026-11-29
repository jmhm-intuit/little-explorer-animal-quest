/* Local access safeguard, not encryption, identity verification or a device-wide lock. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AQParentSecurity=api;})(globalThis,()=>{
 'use strict';const ITERATIONS=210000;
 const hex=b=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');
 const bytes=s=>new Uint8Array(s.match(/../g).map(x=>parseInt(x,16)));
 const recoveryText=x=>String(x||'').toUpperCase().replace(/[ -]/g,'');
 function cryptoAPI(){if(!globalThis.crypto?.subtle)throw Error('A secure website (HTTPS or localhost) is required for the parent PIN. Your journal has not changed.');return globalThis.crypto;}
 async function digest(secret,salt){const api=cryptoAPI();const key=await api.subtle.importKey('raw',new TextEncoder().encode(secret),'PBKDF2',false,['deriveBits']);return hex(new Uint8Array(await api.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:bytes(salt),iterations:ITERATIONS},key,256)));}
 function equal(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;}
 function validRecord(r){return !!r&&r.schemaVersion===1&&r.iterations===ITERATIONS&&/^[a-f0-9]{32}$/.test(r.salt||'')&&/^[a-f0-9]{32}$/.test(r.recoverySalt||'')&&/^[a-f0-9]{64}$/.test(r.pinHash||'')&&/^[a-f0-9]{64}$/.test(r.recoveryHash||'');}
 async function create(pin){if(!/^\d{6}$/.test(pin))throw Error('Choose exactly six digits.');const api=cryptoAPI();const salt=hex(api.getRandomValues(new Uint8Array(16))),recoverySalt=hex(api.getRandomValues(new Uint8Array(16))),recovery=hex(api.getRandomValues(new Uint8Array(16))).toUpperCase();return {record:{schemaVersion:1,iterations:ITERATIONS,salt,recoverySalt,pinHash:await digest(pin,salt),recoveryHash:await digest(recovery,recoverySalt),failures:0,blockedUntil:0},recovery:recovery.match(/.{4}/g).join('-')};}
 async function verify(record,secret,recovery=false){if(!validRecord(record))return false;const normalized=recovery?recoveryText(secret):String(secret||'');if(recovery?!/^[A-F0-9]{32}$/.test(normalized):!/^\d{6}$/.test(normalized))return false;return equal(await digest(normalized,recovery?record.recoverySalt:record.salt),recovery?record.recoveryHash:record.pinHash);}
 function nextAttempt(record,ok,now=Date.now()){const r={...record};if(ok){r.failures=0;r.blockedUntil=0;}else{r.failures=(Number(r.failures)||0)+1;if(r.failures>=5){r.failures=0;r.blockedUntil=now+60000;}}return r;}
 return Object.freeze({ITERATIONS,create,verify,validRecord,nextAttempt,recoveryText});
});
