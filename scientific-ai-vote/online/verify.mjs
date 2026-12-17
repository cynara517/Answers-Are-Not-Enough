import assert from 'node:assert/strict';
import {webcrypto,generateKeyPairSync} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {blank,tally} from './count.mjs';
const {publicKey,privateKey}=generateKeyPairSync('rsa',{modulusLength:3072});
const read=f=>readFileSync(new URL('public/'+f,import.meta.url),'utf-8');
const catalog=JSON.parse(read('models.json'));
const {prepare}=runInNewContext(read('submit.js')+'\nballotBox;',{
 crypto:webcrypto,TextEncoder,AbortController,setTimeout,clearTimeout,btoa,URLSearchParams,
 fetch:async()=>({ok:true,json:()=>publicKey.export({format:'jwk'})})
});
const issues=[];
const cast=async(id,review)=>{
 const pick=catalog[8],custom='Private Write In';
 const {link}=review?await prepare('review',null,['tie','both'],null):
  await prepare('math',[pick,custom],[pick,custom,''],catalog);
 const params=new URL(link).searchParams;
 assert(!link.includes('Private')&&!link.includes('both'));
 issues.push({number:issues.length+1,user:{id,type:'User'},title:params.get('title'),body:params.get('body')});
};
for(let i=1;i<=4;i++){await cast(i,false);await cast(i,true)}
await cast(1,true);
issues.push({...issues[0],number:10,user:{id:40,type:'User'}});
const a=tally(blank(),issues,privateKey).r;
assert.equal(a.models.count,4);assert.equal(a.review.count,4);
assert.deepEqual(a.models.plan,{});assert.deepEqual(a.review.sound,{});
for(let i=5;i<=6;i++){await cast(i,true);await cast(i,false)}
const b=tally(a,issues,privateKey).r;
assert.equal(b.models.count,6);assert.equal(b.combined.models.shown,6);
assert.equal(b.combined.models.plan[catalog[8]],6);assert.equal(b.combined.models.execute.other,6);
assert.equal(b.combined.review.sound.tie,6);assert.equal(b.combined.review.adopt.both,6);
assert.deepEqual(tally(b,issues,privateKey).r,b);
assert(!JSON.stringify(b).includes('Private'));
console.log('Encrypted round trip, deduplication and batch privacy passed.');

const chart=(n,rev)=>({models:{count:n,fields:{math:n},known:{other:n},plan:{other:n},execute:{},evidence:{},checked:'2026-12-17T11:00:00Z'},review:{count:rev,sound:{unknown:rev},adopt:{unknown:rev},checked:'2026-12-17T11:00:00Z'}});
const subset=issues.slice(0,8);
const c=tally(a,subset,privateKey,chart(1,0)).r;
assert.equal(c.combined.models.count,5);
assert.equal(c.combined.models.shown,5);
assert.equal(c.combined.models.plan.other,1);
assert.equal(c.combined.models.fields.math,5);
assert.equal(Object.values(c.combined.models.fields).reduce((a,b)=>a+b,0),c.combined.models.shown);
assert.equal(c.combined.models.plan[catalog[8]],4);
assert.deepEqual(c.models.plan,{});
assert.equal(c.combined.review.shown,0);
assert.deepEqual(tally(c,subset,privateKey,chart(1,0)).r,c);
const d=tally(c,subset,privateKey,chart(5,1)).r;
assert.equal(d.combined.models.shown,5);
assert.equal(d.combined.models.count,9);
assert.deepEqual(d.combined.models.fields,c.combined.models.fields);
assert.equal(d.combined.review.shown,5);
const e=tally(d,issues.slice(0,12),privateKey).r;
assert.equal(e.combined.models.shown,10);
assert.equal(e.combined.models.plan.other,5);
assert.equal(e.combined.models.fields.math,10);
assert.deepEqual(tally(e,issues.slice(0,12),privateKey).r,e);
assert.throws(()=>tally(e,issues.slice(0,12),privateKey,chart(3,1)));
console.log('Combined 4+1, 9 to 10, independent review, replay and rollback checks passed');
