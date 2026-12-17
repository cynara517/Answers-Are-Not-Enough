'use strict';
const sourcesBoard=(()=>{
 const groups={models:['fields','known','plan','execute','evidence'],review:['sound','adopt']};
 const valid=n=>Number.isSafeInteger(n)&&n>=0;
 function check(kind,w){
  if(!w||!valid(w.count)||!valid(w.shown)||w.shown>w.count||w.shown>0&&w.shown<5||!Number.isFinite(Date.parse(w.checked)))throw Error('Invalid aggregate');
  for(const key of groups[kind]){
   const values=Object.values(w[key]);
   if(!values.every(v=>valid(v)&&v<=w.shown))throw Error('Invalid count');
   const sum=values.reduce((s,v)=>s+v,0);
   if(key==='known'?sum<w.shown:['fields','sound','adopt'].includes(key)?sum!==w.shown:sum>w.shown)throw Error('Incomplete aggregate');
  }
  return w;
 }
 function merge(kind,g,w){
  if(!w)return g;
  check(kind,w);
  if(!g)return w;
  const result={count:g.count+w.count,shown:g.shown+w.shown};
  for(const key of groups[kind]){
   result[key]={...g[key]};
   for(const [name,n] of Object.entries(w[key]))result[key][name]=(g[key][name]||0)+n;
  }
  return result;
 }
 async function read(){
  const repo='cynara517/Answers-Are-Not-Enough';
  const fetchOne=async(url,headers={})=>{
   const res=await fetch(url,{headers,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8500)});
   if(!res.ok)throw Error('Unavailable');
   const data=await res.json();
   if(data.version!==1||data.source!=='tencent-survey')throw Error('Invalid source');
   for(const k in groups)if(data[k])check(k,data[k]);
   return data;
  };
  return fetchOne('https://raw.githubusercontent.com/'+repo+'/online-results/wechat.json?t='+Math.floor(Date.now()/60000))
   .catch(()=>fetchOne('https://api.github.com/repos/'+repo+'/contents/wechat.json?ref=online-results',{Accept:'application/vnd.github.raw+json'}));
 }
 return {merge,read};
})();
