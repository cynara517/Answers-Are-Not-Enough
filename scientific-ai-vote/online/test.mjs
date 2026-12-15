import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import worker from './worker/index.js';
const sqlite=new DatabaseSync(':memory:');
sqlite.exec(readFileSync('drizzle/0000_poll.sql','utf-8'));
const DB={
 prepare(s){return {bind(...values){const q=sqlite.prepare(s);return {run:()=>q.run(...values),all:()=>({results:q.all(...values)}),first:()=>q.get(...values)}}}},
 batch(statements){sqlite.exec('begin');try{statements.forEach(s=>s.run());sqlite.exec('commit')}catch(e){sqlite.exec('rollback');throw e}}
};
export const handle=request=>worker.fetch(request,{DB});
const form={field:'chem',known:['Kimi-k3','GPT-6-astra'],picks:['Kimi-k3','','GPT-6-astra'],id:'a'.repeat(32),agree:true};
const post=(b,origin='https://cynara517.github.io')=>handle(new Request('https://example.org/api/vote',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(b)}));
const get=async(q='')=>(await handle(new Request('https://example.org/api/stats'+q))).json();
if(!process.env.LOCAL_PREVIEW){
 assert.deepEqual((await get()).rows,[]);
 const plain=(body,path='',origin='https://cynara517.github.io')=>handle(new Request('https://example.org/api/'+(path||'vote'),{method:'POST',headers:{Origin:origin,'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(body)}));
 assert.equal((await plain(form,'','https://example.net')).status,403);
 assert.equal((await plain({...form,agree:false})).status,400);
 assert.deepEqual(await (await plain(form,'check')).json(),{validated:true,counted:false});
 assert.deepEqual((await get()).rows,[]);
 const fail=await worker.fetch(new Request('https://example.org/api/vote',{method:'POST',headers:{Origin:'https://cynara517.github.io','Content-Type':'text/plain'},body:JSON.stringify(form)}),{DB:null});
 assert.equal(fail.status,503);
 assert.equal(fail.headers.get('Access-Control-Allow-Origin'),'https://cynara517.github.io');
 for(const b of [{agree:false},{field:'bad'},{known:[]},{picks:['','','']},{picks:['other','','']}])assert.equal((await post({...form,...b})).status,400);
 assert.equal((await post(form,'https://example.net')).status,403);
 assert.equal((await plain(form)).status,200);
 assert.equal((await (await post(form)).json()).retry,true);
 assert.equal((await get('?day=today&field=chem')).days[0].n,1);
 assert.equal((await get('?field=physics')).rows.length,0);
 assert.equal((await get()).rows.length,5);
 assert.equal((await post({...form,id:'b'.repeat(32)})).status,200);
 assert.equal((await get()).days[0].n,2);
 const review={field:'review',id:form.id,picks:['reference','generated'],agree:true};
 assert.equal((await post({...review,picks:['both','tie']})).status,400);
 assert.equal((await plain(review)).status,200);
 assert.equal((await get('?field=review')).days[0].n,1);
 assert.equal((await get()).days[0].n,2);
 const catalog=JSON.parse(readFileSync('public/models.json','utf8'));
 assert.deepEqual(catalog.slice(0,8),['Claude-fable-5-1','Claude-opus-5','Deepseek-v4-pro','Glm-5.3','GPT-6-astra','Hy4-preview','Kimi-k3','Qwen3.8-max']);
 assert.equal(new Set(catalog).size,catalog.length);
 for(const [i,name] of catalog.entries()){
  const r=await post({...form,field:'math',known:[name],picks:[name,name,name],id:i.toString(16).padStart(32,'0')});
  assert.equal(r.status,200,name);
 }
 const totals=await get('?field=math');
 for(const name of catalog)for(const metric of ['known','plan','execute','evidence']){
  assert(totals.rows.some(r=>r.item===name&&r.metric===metric&&r.votes===1),name+' '+metric);
 }
 const writeIn=(name,letter)=>post({...form,field:'eng',id:letter.repeat(32),known:[name],picks:[name,'',name]});
 assert.equal((await writeIn('自研模型 Beta 2.1','c')).status,200);
 assert.equal((await writeIn('自研模型   BETA 2.1','d')).status,200);
 assert.equal((await writeIn('gemini neon','e')).status,200);
 assert.equal((await writeIn('gpt 6.3 astra','f')).status,200);
 const eng=(await get('?field=eng')).rows.filter(r=>r.metric==='plan');
 assert.equal(eng.length,3);
 assert(eng.find(r=>r.item.startsWith('自研模型')).votes===2);
 for(const m of ['GPT-6.3 Astra','Gemini 4 Neon'])assert(eng.find(r=>r.item===m).votes===1);
 for(const m of ['https://example.com','<bad>','12345678901','  ','x'.repeat(49),'me@example.org']){
   assert.equal((await writeIn(m,'f')).status,400);
 }
 console.log(catalog.length+' model options checked across all metrics');
 console.log('Voting, consent, allowed models, duplicate handling, dates and fields passed');
}
