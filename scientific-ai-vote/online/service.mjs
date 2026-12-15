const fields=['chem','materials','life','medicine','physics','math','cs','eng','other'];
const metrics=['plan','execute','evidence'];
const day=()=>new Date(Date.now()+28800000).toISOString().slice(0,10);
const urlBase='https://chemhorizon-vote.fairynote32768.chatgpt.site';
const site='https://cynara517.github.io';
const json=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}});
const invalid=()=>json({error:'invalid'},400);
function ballot(b){
 if(b?.field==='review'){
  if(b.agree!==true||typeof b.id!=='string'||!/^[a-f0-9]{32}$/.test(b.id)||
   !Array.isArray(b.picks)||b.picks.length!==2||
   !['reference','generated','tie','unknown'].includes(b.picks[0])||
   !['reference','generated','both','neither','unknown'].includes(b.picks[1]))return null;
  return [['total','n'],['sound',b.picks[0]],['adopt',b.picks[1]]];
 }
 if(b?.agree!==true || !fields.includes(b.field) || !Array.isArray(b.known) ||
    !b.known.length || b.known.length>models.length+modelNames.limit || !Array.isArray(b.picks) || b.picks.length!==3 ||
    !b.picks.some(Boolean) || !b.picks.every(m=>m===''||b.known.includes(m)) ||
    typeof b.id!=='string' || !/^[a-f0-9]{32}$/.test(b.id))return null;
 const names=b.known.map(m=>modelNames.resolve(m,models));
 if(names.includes('')||new Set(names.map(modelNames.key)).size!==names.length||
    names.filter(m=>!models.includes(m)).length>modelNames.limit)return null;
 const items=[['total','n'],...names.map(m=>['known',m])];
 b.picks.forEach((m,i)=>{if(m)items.push([metrics[i],names[b.known.indexOf(m)]])});
 return items;
}
async function vote(request,db){
 const type=request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
 // A plain UTF-8 body avoids a second network round trip for GitHub Pages.
 // Only the explicitly allowed origins may use this browser submission format.
 if(!['application/json','text/plain'].includes(type)||
    (type==='text/plain'&&!request.headers.get('origin'))||
    Number(request.headers.get('content-length'))>4096)return invalid();
 let b;
 try{
  const text=await request.text();
  if(text.length>4096)return invalid();
  b=JSON.parse(text);
 }catch{return invalid()}
 const pairs=ballot(b);
 if(!pairs)return invalid();
 // Read-only validation never inserts a receipt or a count.
 if(new URL(request.url).pathname==='/api/check'){
  await db.prepare('SELECT COUNT(*) AS available FROM poll_counts WHERE 0').bind().first();
  return json({validated:true,counted:false});
 }
 const now=Math.floor(Date.now()/1000), stamp=day();
 const id=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode((b.field==="review"?"review:":"")+b.id))),x=>x.toString(16).padStart(2,'0')).join('');
 const stmt=db.prepare('INSERT INTO poll_counts(day,field,metric,item,n) VALUES(?,?,?,?,1) ON CONFLICT(day,field,metric,item) DO UPDATE SET n=n+1');
 try{
  // D1 executes the batch atomically. A duplicate receipt aborts every increment.
  await db.batch([db.prepare('DELETE FROM poll_receipts WHERE expires <= ?').bind(now),
   db.prepare('INSERT INTO poll_receipts(id,expires) VALUES(?,?)').bind(id,now+86400),
   ...pairs.map(([k,m])=>stmt.bind(stamp,b.field,k,m))]);
 }catch(e){
  if(await db.prepare('SELECT id FROM poll_receipts WHERE id=?').bind(id).first())return json({ok:true,retry:true});
  throw e;
 }
 return json({ok:true});
}
async function stats(url,db){
 const f=url.searchParams.get('field')||'all',d=url.searchParams.get('day')||'all';
 if(![...fields,'review','all'].includes(f)||!['today','all','2026-12-18'].includes(d))return invalid();
 const conditions=[],params=[];
 if(f!=='all'){conditions.push('field=?');params.push(f)}else conditions.push("field <> 'review'")
 if(d!=='all'){conditions.push('day=?');params.push(d==='today'?day():d)}
 const where=conditions.length?' WHERE '+conditions.join(' AND '):'';
 const rows=await db.prepare('SELECT metric,item,SUM(n) AS votes FROM poll_counts'+where+' GROUP BY metric,item').bind(...params).all();
 const days=await db.prepare("SELECT day,SUM(n) AS n FROM poll_counts"+where+(where?' AND ':' WHERE ')+"metric='total' GROUP BY day ORDER BY day").bind(...params).all();
 // Merge spelling variants across days, including names later added to the catalog.
 const labels=new Map(models.map(m=>[modelNames.key(m),m])),combined=new Map();
 for(const r of rows.results){
  if(f!=='review'&&r.metric!=='total'){
   const id=modelNames.key(r.item);
   if(!labels.has(id))labels.set(id,r.item);
   r.item=labels.get(id);
  }
  const k=r.metric+'/'+r.item;
  if(combined.has(k))combined.get(k).votes+=r.votes;else combined.set(k,r);
 }
 return json({rows:[...combined.values()],days:days.results,today:day()});
}
export default {async fetch(request,env){
 const url=new URL(request.url),path=url.pathname,origin=request.headers.get('Origin');
 const allowed=!origin||[url.origin,site,urlBase].includes(origin);
 if(!allowed && request.method!=='GET')return new Response('Forbidden',{status:403});
 let response;
 try{
  if(request.method==='OPTIONS')response=new Response(null,{status:204});
  else if(request.method==='POST'&&(path==='/api/vote'||path==='/api/check'))response=await vote(request,env.DB);
  else if(request.method==='GET'&&path==='/api/stats')response=await stats(url,env.DB);
  else if(['GET','HEAD'].includes(request.method)&&Object.hasOwn(files,path)){
   const [mime,data]=files[path];
   response=new Response(request.method==='HEAD'?null:data,{headers:{'Content-Type':mime+'; charset=UTF-8','Cache-Control':'no-cache','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}});
  }else response=json({error:'not found'},404);
 }catch{response=json({error:'unavailable'},503)}
 if(allowed&&origin){
  response.headers.set('Access-Control-Allow-Origin',origin);
  response.headers.set('Vary','Origin');
  response.headers.set('Access-Control-Allow-Methods','GET, POST, OPTIONS');
  response.headers.set('Access-Control-Allow-Headers','Content-Type');
  response.headers.set('Access-Control-Max-Age','600');
 }
 return response;
}};
