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
assert.equal(b.models.count,6);assert.equal(b.models.shown,5);
assert.equal(b.models.plan[catalog[8]],5);assert.equal(b.models.execute.other,5);
assert.equal(b.review.sound.tie,5);assert.equal(b.review.adopt.both,5);
assert.deepEqual(tally(b,issues,privateKey).r,b);
assert(!JSON.stringify(b).includes('Private'));
console.log('Encrypted round trip, deduplication and batch privacy passed.');
