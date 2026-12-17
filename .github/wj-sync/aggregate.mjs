import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const models=JSON.parse(readFileSync(new URL('../../scientific-ai-vote/online/public/models.json',import.meta.url)));
const fieldNames=['化学','材料','生命科学','医学','物理','数学','计算机与人工智能','控制与工程','其他交叉学科'];
const fields=Object.fromEntries(fieldNames.map((s,i)=>[s,['chem','materials','life','medicine','physics','math','cs','eng','other'][i]]));
const known={...Object.fromEntries(models.slice(0,20).map(k=>[k,k])),其他模型:'other'};
const picks={...known,'无法判断，跳过此项':'skip'};
const pair={'标准 A':'reference','标准 B':'generated',无法判断:'unknown'};
export const forms={
 models:{id:'29111267',questions:[
  ['fields','你的研究方向',fields],['known','你用过或熟悉哪些模型？',known],
  ['plan','科研规划：谁最会设计研究方案？',picks],
  ['execute','科研执行：谁最能用好工具完成任务？',picks],
  ['evidence','证据可靠性：谁最会核对证据、发现错误？',picks]]},
 review:{id:'29111281',questions:[
  ['sound','哪套在科学上更合理？',{...pair,相当:'tie'}],
  ['adopt','你更愿意用哪套给 AI 打分？',{...pair,均可:'both',均不合适:'neither'}]]}
};
export function extract(kind,text){
 const {id,questions}=forms[kind];
 const lines=text.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
 assert(lines.includes('ID: '+id));
 const titles=questions.map(([,s],i)=>lines.indexOf((i+1)+'. '+s));
 assert.equal(lines.filter(l=>/^\d+\. /.test(l)).length,questions.length);
 const result={};
 for(const [i,[key,,map]] of questions.entries()){
  assert(titles[i]>=0);
  const block=lines.slice(titles[i]+1,titles[i+1]);
  const n=Number(block.join(' ').match(/填写\s+(\d+)/)?.[1]);
  assert(Number.isSafeInteger(n)&&n>=0&&n<=100000);
  result.count??=n;
  assert.equal(n,result.count);
  const values={};
  for(let j=0;j<block.length;j++){
   if(!Object.hasOwn(map,block[j]))continue;
   const name=map[block[j]];
   assert(/^\d+$/.test(block[j+1])&&/^[\d.]+%$/.test(block[j+2]));
   const v=Number(block[j+1]);
   assert(v<=n);
   if(Object.hasOwn(values,name))assert.equal(v,values[name]);
   values[name]=v;
  }
  assert.equal(Object.keys(values).length,Object.keys(map).length);
  const sum=Object.values(values).reduce((s,v)=>s+v,0);
  assert(key==='known'?sum>=n:sum===n);
  delete values.skip;
  result[key]=Object.fromEntries(Object.entries(values).filter(([,n])=>n>0));
 }
 if(kind==='models')for(const key of ['plan','execute','evidence'])
  for(const [k,v] of Object.entries(result[key]))assert(v<=(result.known[k]||0));
 return result;
}
// The chart is cumulative. Never add the same snapshot twice or publish a small delta.
export function release(kind,old,data,now){
 const prev=old||{shown:0,count:0,...Object.fromEntries(forms[kind].questions.map(([key])=>[key,{}]))};
 assert(data.count>=prev.count);
 const delta=data.count-prev.shown;
 for(const [k] of forms[kind].questions){
  for(const name of new Set([...Object.keys(prev[k]),...Object.keys(data[k])])){
   const diff=(data[k][name]||0)-(prev[k][name]||0);
   assert(diff>=0&&diff<=delta);
  }
 }
 if(!prev.error&&prev.count===data.count&&Date.parse(now)-Date.parse(prev.checked)<3600000)return prev;
 return {...(delta>=5?{...data,shown:data.count}:prev),count:data.count,checked:now,error:false};
}
