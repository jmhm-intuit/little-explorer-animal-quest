/* Local-only support report model. No transport, browser fingerprinting or journal reads. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AQSupport=api;})(globalThis,()=>{
 'use strict';
 const TYPES={bug:'Report a problem',suggestion:'Suggest an improvement',fact:'Report an animal fact'};
 const AREAS=['Discover','Journal','Quiz','Parent tools','Install / update','Other'];
 const ERRORS=['','SAVE_FAILED','PHOTO_OPEN_FAILED','BACKUP_RESTORE_FAILED','OFFLINE_UNAVAILABLE'];
 const LIMITS={summary:500,expected:400,steps:600,experienceChild:400,experienceParent:400,statement:500,reference:240,device:120};
 const clean=(x,n)=>String(x||'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').slice(0,n).trim();
 function normalize(raw={}){raw=raw&&typeof raw==='object'?raw:{};const d={schemaVersion:1,type:Object.hasOwn(TYPES,raw.type)?raw.type:'bug',area:AREAS.includes(raw.area)?raw.area:'Other',repeats:['unknown','once','sometimes','always'].includes(raw.repeats)?raw.repeats:'unknown',animalId:/^[a-z0-9-]{1,60}$/.test(raw.animalId||'')?raw.animalId:'',includeTechnical:raw.includeTechnical===true,errorCode:ERRORS.includes(raw.errorCode)?raw.errorCode:''};for(const [k,n] of Object.entries(LIMITS))d[k]=clean(raw[k],n);return d;}
 function hasContent(d){d=normalize(d);return Object.keys(LIMITS).some(k=>d[k]);}
 function compile(raw,context={}){const d=normalize(raw);const fields=[['Area',d.area]];
 if(d.type==='fact')fields.push(['Catalog animal',clean(context.animalName||'Not selected',100)],['Statement to review',d.statement],['Suggested reference (optional)',d.reference]);
 fields.push([d.type==='suggestion'?'Suggestion':'What happened',d.summary],['Expected result',d.expected]);
 if(d.type==='bug')fields.push(['Steps to reproduce',d.steps],['Frequency',d.repeats]);
 fields.push(['Child experience (no names)',d.experienceChild],['Parent experience',d.experienceParent],['Device / OS (parent entered)',d.device]);
 if(d.includeTechnical){const safe=v=>clean(v,100).replace(/[\r\n]/g,' ');fields.push(['App version',safe(context.version)],['Build',safe(context.buildId)],['Content revision',safe(context.contentRevision)],['Screen',d.area]);if(d.errorCode)fields.push(['Selected error code',d.errorCode]);}
 const name=d.type==='bug'?'Bug Report':d.type==='fact'?'Animal Fact Report':'App Feedback';
 return {subject:`[Little Explorer:Animal Quest ${name}]`,body:`Little Explorer: Animal Quest\n${TYPES[d.type]}\n\n`+fields.filter(([,v])=>v).map(([k,v])=>`${k}:\n${v}`).join('\n\n')+'\n\nReport composed locally and reviewed by a grown-up. No journal files are attached.',draft:d};
 }
 function emailReady(c={}){return c.supportEnabled===true&&c.publisherApproved===true&&c.supportMailboxConfirmed===true&&typeof c.publisherName==='string'&&c.publisherName.trim().length>0&&Number.isInteger(c.supportRetentionDays)&&c.supportRetentionDays>0&&/^[^\s@<>?\r\n]+@[^\s@<>?\r\n]+\.[^\s@<>?\r\n]+$/.test(c.supportEmail||'')&&!/@example\.(com|org|net)$/i.test(c.supportEmail);}
 function mailto(report,c){if(!emailReady(c))throw Error('Support is not configured. Copy or save the report instead.');const url='mailto:'+encodeURIComponent(c.supportEmail).replace(/%40/g,'@')+'?subject='+encodeURIComponent(report.subject)+'&body='+encodeURIComponent(report.body);if(url.length>7500)throw Error('This report is too long for a reliable email link. Copy it into your email app instead.');return url;}
 return Object.freeze({TYPES,AREAS,ERRORS,LIMITS,normalize,hasContent,compile,emailReady,mailto});
});
