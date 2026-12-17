// Only aggregate counters are sealed here. No ballot, respondent or per-person choice is stored.
import {createCipheriv,createDecipheriv,hkdfSync,randomBytes} from 'node:crypto';
import assert from 'node:assert/strict';
const kinds=['models','review'];
const derive=key=>hkdfSync('sha256',key.export({format:'der',type:'pkcs8'}),'ChemHorizon','combined-counters-v1',32);
function seal(value,key){
 const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',derive(key),iv);
 const bytes=Buffer.from(JSON.stringify(value));
 assert(bytes.length<16384);
 const padded=Buffer.alloc(16384,32);
 bytes.copy(padded);
 return Buffer.concat([iv,c.update(padded),c.final(),c.getAuthTag()]).toString('base64');
}
function open(value,key){
 const bytes=Buffer.from(value,'base64');
 const d=createDecipheriv('aes-256-gcm',derive(key),bytes.subarray(0,12));
 d.setAuthTag(bytes.subarray(-16));
 return JSON.parse(Buffer.concat([d.update(bytes.subarray(12,-16)),d.final()]));
}
export function combine(previous,issues,key,fresh,count,blank){
 const initial=blank();
 const saved=previous.sealedCounters?open(previous.sealedCounters,key):{github:{models:previous.models,review:previous.review},wechat:{}};
 const state=structuredClone(saved);
 const input={...initial,...state.github,receipts:previous.receipts,used:previous.used};
 const {r:gh,close}=count(input,issues,key);
 const r={...previous,receipts:gh.receipts,used:gh.used,combined:{}};
 for(const kind of kinds){
  const g=gh[kind],prior=previous.combined?.[kind]||previous[kind];
  assert(g.count>=previous[kind].count,'Previously accepted ballots are missing');
  state.github[kind]=g;
  const incoming=fresh?.[kind],last=state.wechat[kind];
  if(incoming){
   assert(incoming.count>=(last?.count||0),'Survey count decreased');
   for(const name in initial[kind]){
    if(['count','shown'].includes(name))continue;
    for(const [label,v] of Object.entries(last?.[name]||{}))assert((incoming[name][label]||0)>=v,'Survey distribution decreased');
   }
   if(!last||last.error||last.count!==incoming.count||Date.parse(incoming.checked)-Date.parse(last.checked)>=3600000)
    state.wechat[kind]=incoming;
  }else if(fresh&&last)last.error=true;
  const w=state.wechat[kind];
  // Retain the old GitHub-only count for receipts, never publish a source breakdown.
  r[kind]={...initial[kind],count:g.count};
  const total=g.count+(w?.count||0);
  const out=r.combined[kind]={...prior,count:total,checked:w?.checked||null,error:Boolean(w?.error)};
  assert(total>=prior.shown);
  if(total-prior.shown>=5){
   for(const k of Object.keys(initial[kind])){
    if(['count','shown'].includes(k))continue;
    out[k]={...g[k]};
    for(const [name,v] of Object.entries(w?.[k]||{}))out[k][name]=(out[k][name]||0)+v;
   }
   out.shown=total;
  }
 }
 if(!previous.sealedCounters||JSON.stringify(state)!==JSON.stringify(saved))r.sealedCounters=seal(state,key);
 return {r,close};
}
