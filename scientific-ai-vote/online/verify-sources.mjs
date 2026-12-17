import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {blank} from './count.mjs';
const source=readFileSync(new URL('public/results.js',import.meta.url),'utf8');
const git=blank();
git.updated=new Date().toISOString();
git.models.count=4;git.review.count=2;
git.combined={models:{...git.models,count:9,shown:6,fields:{chem:1,life:1,eng:3,cs:1},known:{Example:6},plan:{Example:6},checked:git.updated},review:{...git.review,checked:git.updated}};
const g=structuredClone(git);
for(const k of ['models','review'])for(const lang of ['zh','en']){
 const root={querySelectorAll:()=>[]};
 const ctx={fetch:async()=>({ok:true,json:async()=>({workflow_runs:[{status:'completed',conclusion:'success',updated_at:git.updated}]})}),AbortSignal,document:{getElementById:()=>root},ballotBox:{totals:async fresh=>{assert.equal(fresh,true);return git}},setInterval(){},clearInterval(){}};
 const board=vm.runInNewContext(source+';onlineBoard',ctx);
 board(k,(a,b)=>lang==='zh'?a:b,lang);
 await new Promise(r=>setImmediate(r));
 assert(root.innerHTML.includes('<b>'+(k==='models'?9:2)+'</b>'));
 assert(root.innerHTML.includes(lang==='zh'?'GitHub 和微信':'GitHub and WeChat'));
 assert(root.innerHTML.includes(lang==='zh'?'最近成功同步':'Last successful sync'));
 assert.equal(root.innerHTML.includes('class="score"'),k==='models');
 if(k==='models'){
  assert(root.innerHTML.includes('6 / 9'));
  assert(root.innerHTML.includes(lang==='zh'?'另有 3 票':'3 more'));
  assert(root.innerHTML.includes(lang==='zh'?'再收 2 票':'2 more needed'));
 }
 assert.equal(root.innerHTML.includes('Example'),k==='models');
 assert(root.innerHTML.includes(k==='models'?'29111267':'29111281'));
 assert.equal(root.innerHTML.match(/<small>GitHub<\/small>/),null);
}
assert.deepEqual(git,g);
console.log('Bilingual combined boards, links and suppression passed.');

const submit=readFileSync(new URL('public/submit.js',import.meta.url),'utf8');
for(const [path,id] of [['/','29111267'],['/review.html','29111281']]){
 const env={location:{pathname:path},TextEncoder};
 const intro=vm.runInNewContext(submit+';ballotBox.intro',env);
 assert(intro(zh=>zh).includes('用微信填写腾讯问卷，无需 GitHub 登录'));
 assert(intro(zh=>zh).includes('wj.qq.com/s2/'+id+'/'));
}
for(const apiOK of [false,true]){
 for(const oldPath of ['refs/heads/','other']){
  const env={TextEncoder,AbortController,setTimeout,clearTimeout,fetch:async url=>{
   const api=url.includes('api.github.com');
   const stale=(url.includes('refs/heads/'))===(oldPath==='refs/heads/');
   const updated=api?'2026-12-17T13:08:00Z':stale?'2026-12-17T12:50:00Z':'2026-12-17T13:06:00Z';
   return {ok:!api||apiOK,json:async()=>({...git,updated})};
  }};
  const totals=vm.runInNewContext(submit+';ballotBox.totals',env);
  assert.equal((await totals(true)).updated,apiOK?'2026-12-17T13:08:00Z':'2026-12-17T13:06:00Z');
  assert.equal((await totals(false)).updated,'2026-12-17T13:06:00Z');
 }
}
console.log('Limited API and stale GitHub content snapshots handled.');
