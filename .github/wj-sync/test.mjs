import {forms,extract,release} from './aggregate.mjs';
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
 const zero=release(k,null,read(0),now);
 const a=release(k,zero,read(4),now);
 const first=k==='models'?'plan':'adopt';
 assert.deepEqual(a[first],{});
 const b=release(k,a,read(6),now);
 assert.equal(b.shown,6);
 assert.deepEqual(release(k,b,read(6),now),b);
 const c=release(k,b,read(10),now);
 assert.deepEqual(c[first],b[first]);
 assert.equal(c.shown,6);
 assert.equal(release(k,c,read(11),now).shown,11);
 assert.throws(()=>release(k,c,read(2),now));
 if(k==='review')assert.equal(b.adopt.reference,6);
}
console.log('Aggregate reader and privacy checks passed');
