// This file runs only in GitHub Actions. Never log issue bodies or decrypted ballots.
import {privateDecrypt,publicEncrypt,createPrivateKey,createHash,randomBytes} from 'node:crypto';
import {combine} from './combined.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const read=file=>JSON.parse(readFileSync(new URL('./public/'+file,import.meta.url)));
const catalog=read('models.json');
const pub=read('vote-key.json');
const digest=value=>createHash('sha256').update(value).digest('hex');
const fieldNames=['chem','materials','life','medicine','physics','math','cs','eng','other'];
export const blank=()=>({version:1,models:{count:0,shown:0,known:{},plan:{},execute:{},evidence:{},fields:{}},review:{count:0,shown:0,sound:{},adopt:{}},receipts:{},used:[]});
const inc=(obj,k)=>obj[k]=(obj[k]||0)+1;
function parse(cipher,key){
 if(!/^[a-zA-Z0-9_-]{512}$/.test(cipher))return;
 const data=privateDecrypt({key,oaepHash:'sha256'},Buffer.from(cipher,'base64url'));
 const v=JSON.parse(data.toString());
 if(!Array.isArray(v)||v[0]!==1||v.length!==4)return;
 const [,field,known,picks]=v;
 if(!Array.isArray(picks))return;
 if(field==='review'){
  if(known!==null||picks.length!==2||!['generated','reference','tie','unknown'].includes(picks[0])||!['generated','reference','both','neither','unknown'].includes(picks[1]))return;
  return {kind:'review',picks};
 }
 if(!fieldNames.includes(field)||!Array.isArray(known)||!known.length||known.length>catalog.length+1||
 !known.every(i=>Number.isInteger(i)&&i>=-1&&i<catalog.length)||new Set(known).size!==known.length||
 picks.length!==3||!picks.some(i=>i!==null)||!picks.every(i=>i===null||known.includes(i)))return;
 return {kind:'models',field,known,picks};
}
function privateTally(previous,issues,key){
 const r=structuredClone(previous),used=new Set(r.used),pending={models:[],review:[]},close=[];
 for(const [id,receipt] of Object.entries(r.receipts))if(!used.has(+id))delete r.receipts[id];
 const seen=new Set(Object.values(r.receipts).map(x=>x.hash));
 const accounts=new Set(Object.values(r.receipts).map(x=>x.uid));
 for(const issue of issues){
  const {number,user,title,body}=issue;
  if(issue.pull_request||user?.type!=='User'||!Number.isSafeInteger(user.id)||!Number.isSafeInteger(number)||!/^\[ChemHorizon vote\] [a-f0-9]{12}$/.test(title))continue;
  const cipher=body?.trim().match(/^CHV1\.([\w-]{512})$/)?.[1];
  if(!cipher||!title.endsWith(digest(cipher).slice(0,12)))continue;
  if(issue.state==='open')close.push(number);
  if(used.has(number))continue;
  const hash=digest(cipher);
  if(seen.has(hash))continue;
  let ballot;
  try{ballot=parse(cipher,key)}catch{continue}
  if(!ballot)continue;
  const uid=digest(ballot.kind+'-'+user.id);
  if(accounts.has(uid))continue;
  seen.add(hash);accounts.add(uid);
  r.receipts[number]={hash,uid};
  pending[ballot.kind].push({number,...ballot});
 }
 const name=i=>i===-1?'other':catalog[i];
 for(const kind of ['models','review']){
  const bucket=r[kind],queue=pending[kind];
  bucket.count=bucket.shown+queue.length;
  for(const b of queue){
   if(kind==='review'){inc(bucket.sound,b.picks[0]);inc(bucket.adopt,b.picks[1])}
   else{
    for(const i of b.known)inc(bucket.known,name(i));
    b.picks.forEach((n,i)=>{if(n!==null)inc(bucket[['plan','execute','evidence'][i]],name(n))});
    inc(bucket.fields,b.field);
   }
   r.used.push(b.number);bucket.shown++;
  }
 }
 return {r,close};
}
export const tally=(previous,issues,key,fresh)=>combine(previous,issues,key,fresh,privateTally,blank);
const api='https://api.github.com/repos/cynara517/Answers-Are-Not-Enough';
async function request(path,method='GET',data){
 const response=await fetch(api+path,{method,redirect:'error',headers:{Authorization:'Bearer '+process.env.GITHUB_TOKEN,'User-Agent':'ChemHorizon','Accept':'application/vnd.github+json','Content-Type':'application/json'},body:data?JSON.stringify(data):undefined});
 if(!response.ok)throw Error('GitHub '+method+' failed '+response.status);
 return response.json();
}
async function main(){
 const key=createPrivateKey({key:Buffer.from(process.env.VOTE_KEY,'base64'),format:'der',type:'pkcs8'});
 // A mismatch must fail the run, never show a spurious zero.
 const test=randomBytes(16);
 const {createPublicKey}=await import('node:crypto');
 const cipher=publicEncrypt({key:createPublicKey({key:pub,format:'jwk'}),oaepHash:'sha256'},test);
 assert(privateDecrypt({key,oaepHash:'sha256'},cipher).equals(test));
 const doc=await request('/contents/totals.json?ref=online-results');
 const previous=JSON.parse(Buffer.from(doc.content,'base64'));
 assert.equal(previous.version,1);
 const issues=[];
 for(let page=1;;page++){
  const rows=await request('/issues?state=all&sort=created&direction=asc&per_page=100&page='+page);
  issues.push(...rows);
  if(rows.length<100)break;
 }
 const fresh=process.env.CHART_INPUT?JSON.parse(readFileSync(process.env.CHART_INPUT,'utf8')):null;
 const {r,close}=tally(previous,issues,key,fresh);
 if(!previous.updated||JSON.stringify(previous)!==JSON.stringify(r)){
  r.updated=new Date().toISOString();
  await request('/contents/totals.json','PUT',{branch:'online-results',message:'Update encrypted poll receipts and batch totals',sha:doc.sha,content:Buffer.from(JSON.stringify(r,null,2)+'\n').toString('base64')});
 }
 if(!fresh)for(const i of close)await request('/issues/'+i,'PATCH',{state:'closed'});
 console.log('Ballot key verified. Published counts checked.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
