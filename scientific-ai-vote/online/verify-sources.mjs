import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {blank} from './count.mjs';
const source=readFileSync(new URL('public/results.js',import.meta.url),'utf8');
const git=blank();
git.updated=new Date().toISOString();
git.models.count=4;git.review.count=2;
git.combined={models:{...git.models,count:5,shown:5,fields:{chem:5},known:{Example:5},plan:{Example:5},checked:git.updated},review:{...git.review,checked:git.updated}};
const g=structuredClone(git);
for(const k of ['models','review'])for(const lang of ['zh','en']){
 const root={querySelectorAll:()=>[]};
 const ctx={fetch:async()=>({ok:true,json:async()=>({workflow_runs:[{status:'completed',conclusion:'success',updated_at:git.updated}]})}),AbortSignal,document:{getElementById:()=>root},ballotBox:{totals:async fresh=>{assert.equal(fresh,true);return git}},setInterval(){},clearInterval(){}};
 const board=vm.runInNewContext(source+';onlineBoard',ctx);
 board(k,(a,b)=>lang==='zh'?a:b,lang);
 await new Promise(r=>setImmediate(r));
 assert(root.innerHTML.includes('<b>'+(k==='models'?5:2)+'</b>'));
 assert(root.innerHTML.includes(lang==='zh'?'GitHub 和微信':'GitHub and WeChat'));
 assert(root.innerHTML.includes(lang==='zh'?'最近成功同步':'Last successful sync'));
 assert.equal(root.innerHTML.includes('class="score"'),k==='models');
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
