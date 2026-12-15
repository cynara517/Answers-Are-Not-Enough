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
 for(const b of [{agree:false},{field:'bad'},{known:[]},{picks:['','','']},{picks:['other','','']}])assert.equal((await post({...form,...b})).status,400);
 assert.equal((await post(form,'https://example.net')).status,403);
 assert.equal((await post(form)).status,200);
 assert.equal((await (await post(form)).json()).retry,true);
 assert.equal((await get('?day=today&field=chem')).days[0].n,1);
 assert.equal((await get('?field=physics')).rows.length,0);
 assert.equal((await get()).rows.length,5);
 assert.equal((await post({...form,id:'b'.repeat(32)})).status,200);
 assert.equal((await get()).days[0].n,2);
 const review={field:'review',id:form.id,picks:['reference','generated'],agree:true};
 assert.equal((await post({...review,picks:['both','tie']})).status,400);
 assert.equal((await post(review)).status,200);
 assert.equal((await get('?field=review')).days[0].n,1);
 assert.equal((await get()).days[0].n,2);
 console.log('Voting, consent, allowed models, duplicate handling, dates and fields passed');
}
