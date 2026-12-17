import {forms,extract} from './aggregate.mjs';
import assert from 'node:assert/strict';
function sample(kind,n){
 const {id,questions}=forms[kind];
 return ['ID: '+id,...questions.flatMap(([key,title,map],i)=>[
  (i+1)+'. '+title,'单选 / 填写率 100% / 填写 '+n,
  ...Object.keys(map).flatMap((name,j)=>[name,j?0:n,'0%',name,j?0:n,'0%'])
 ])].join('\n');
}
for(const k of ['models','review']){
 const now=new Date().toISOString();
 const read=n=>extract(k,sample(k,n));
 assert.throws(()=>extract(k,sample(k,2).replace(forms[k].id,'29111102')));
 assert.throws(()=>extract(k,sample(k,2).replace('\n2\n0%','\n1\n0%')));
 if(k==='models'){
  const rendered=sample(k,2);
  const decorated=rendered.replace('其他模型\n0\n0%\n其他模型','其他模型____________\n0\n0%\n其他模型____________');
  assert.notEqual(decorated,rendered);
  assert.deepEqual(extract(k,decorated),read(2));
 }
 assert.equal(read(0).count,0);
 assert.equal(read(4).count,4);
 if(k==='review')assert.equal(read(6).adopt.reference,6);
}
console.log('Chart IDs, duplicated rendering and option checks passed');
