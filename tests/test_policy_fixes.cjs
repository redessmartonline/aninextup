const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const api=require('../assets/verified-broadcasts.js');
const today=new Date('2026-12-06T12:00:00Z');
assert.deepEqual(api.state(today).items.map(e=>e.id),['blue-box-s2-9','yozakura-48','ace-of-diamond-act-ii-s2-22','appraisal-skill-35','hotel-inhumans-23']);
assert.equal(api.weekState(today).items.length,5);
assert.match(api.renderWeek(today),/December 6, 2026/);
assert.match(api.renderWeek(today),/not a complete weekly lineup/);
assert.doesNotMatch(api.render(new Date('2026-12-13T12:00:00Z')),/episode-card/);
assert.doesNotMatch(api.renderWeek(new Date('2026-12-13T12:00:00Z')),/Episode 22|Request 23/);
// A newsletter visit must not open a dialog; a deliberate click still opens it.
let opened=0,handler;
const status={},input={},button={};
const form={getAttribute:()=> 'status',querySelector:s=>s==='input[type="email"]'?input:button,addEventListener(){}};
const popup={showModal(){opened++},close(){},querySelector:()=>({addEventListener(){}})};
vm.runInNewContext(fs.readFileSync('assets/newsletter.js','utf8'),{
 document:{getElementById:id=>id==='newsletter-popup'?popup:id==='newsletter-popup-signup'?form:id==='status'?status:null,querySelectorAll:()=>[{addEventListener:(event,fn)=>handler=fn}]},
 fetch:()=>Promise.resolve({ok:true,json:()=>Promise.resolve({available:true})})
});
assert.equal(opened,0);handler();assert.equal(opened,1);
// Consent revocation becomes visible only when the applicable TCF API confirms GDPR.
let listener,click;
const entry={hidden:true};const settings={parentElement:entry,addEventListener:(event,fn)=>click=fn};
const win={__tcfapi:(command,version,fn)=>listener=fn};
vm.runInNewContext(fs.readFileSync('assets/advertising-consent.js','utf8'),{window:win,document:{querySelector:()=>settings}});
win.googlefc.callbackQueue[0].CONSENT_API_READY();listener({gdprApplies:false},true);assert.equal(entry.hidden,true);listener({gdprApplies:true},true);assert.equal(entry.hidden,false);
let revoked=0;win.googlefc.showRevocationMessage=()=>revoked++;click();win.googlefc.callbackQueue[1].CONSENT_API_READY();assert.equal(revoked,1);
console.log('PASS: dated broadcasts expire; newsletter stays optional; advertising revocation respects TCF readiness.');

// This Week must retain its own description when the shared timezone renderer runs.
const weekMeta={content:'Weekly anime broadcast selection'};
const weekList={innerHTML:'',dataset:{}};
class CurrentDate extends Date{constructor(...args){super(...(args.length?args:['2026-12-06T12:00:00Z']));}}
vm.runInNewContext(fs.readFileSync('assets/verified-broadcasts.js','utf8'),{
 window:{},Date:CurrentDate,Intl,setInterval(){},document:{hidden:false,addEventListener(){},getElementById:()=>null,querySelector:selector=>selector==='[data-verified-week]'?weekList:selector==='meta[name="description"]'?weekMeta:null}
});
assert.equal(weekMeta.content,'Weekly anime broadcast selection');
assert.equal((weekList.innerHTML.match(/class="episode-card"/g)||[]).length,5);
