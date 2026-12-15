'use strict';
const $=k=>document.getElementById(k), view=$('view');
const api=location.hostname==='cynara517.github.io'?'https://chemhorizon-vote.fairynote32768.chatgpt.site':'';
const params=new URLSearchParams(location.search),board=params.has('board');
let lang=params.get('lang')==='en'?'en':'zh',packet=null,done=false,agreed=false,waiting=false,results=null,duplicate=false;
const t=(a,b)=>lang==='en'?b:a;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const order=crypto.getRandomValues(new Uint8Array(1))[0]%2?[1,0]:[0,1];
const answers=['',''];
const options=[['tie','相当','Equally sound'],['both','均可','Either'],['neither','均不合适','Neither'],['unknown','无法判断','Unsure']];
const title=i=>i?t('你更愿意用哪套给 AI 打分？','Which would you use to grade AI responses?'):t('哪套在科学上更合理？','Which is more scientifically sound?');
const extra=i=>options.filter(([v])=>i?v!=='tie':!['both','neither'].includes(v));
const submitted=['reference','generated'];
const sources=()=>[t('专家参考量表','Expert reference'),t('DSR 量表','DSR rubric')];
function draw(){
 document.documentElement.lang=t('zh-CN','en');
 document.title='ChemHorizon · '+t('评分细则盲评','Blind rubric review');
 $('home').textContent=t('科研模型投票','Model vote');
 document.querySelectorAll('[data-lang]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.lang===lang);b.onclick=()=>{if(!waiting){lang=b.dataset.lang;draw()}}});
 if(board){summary();return}
 if(!packet){view.innerHTML='<h1>'+t('现场盲评','On-site blind review')+'</h1><p>'+t('请使用展位提供的专属链接打开题目。','Please open the invitation link provided at the poster.')+'</p>';return}
 const [question,context,criteria,weights,explanation,closing]=packet[lang].map(v=>v);
 if(done){
  view.innerHTML='<div class="tag">'+(agreed?(duplicate?t('已保留首次投票','First vote retained'):t('投票已计入','Vote counted')):t('仅体验 · 未保存','Practice · Nothing saved'))+'</div><h1>'+t('两套标准的区别','Comparing the two rubrics')+'</h1>'+
  order.map((k,i)=>'<article><h2>'+('AB'[i])+' · '+sources()[k]+'</h2><p>'+esc(explanation[k])+'</p></article>').join('')+'<p class="note">'+esc(closing)+'</p><a href="?board&lang='+lang+'">'+t('查看单题汇总','View case results')+'</a>';return;
 }
 const group=i=>'<section class="card"><h2>'+title(i)+'</h2><div class="choices">'+[['A','A','A'],['B','B','B'],...extra(i)].map(([v,z,e])=>'<label class="choice"><input type="radio" name="q'+i+'" value="'+v+'" '+(answers[i]===v?'checked':'')+'><span>'+t(z,e)+'</span></label>').join('')+'</div></section>';
 view.innerHTML='<div class="tag">'+t('现场阅读 · 请勿转发或拍照','On-site only · Please do not share or photograph')+'</div><h1>'+esc(question)+'</h1><div class="card"><p style="white-space:pre-line">'+esc(context)+'</p></div>'+
 '<p>'+t('两套评分细则均为摘要，随机排列。请独立判断，选择后揭晓来源。','Both rubrics are condensed and presented in random order. Vote independently before viewing the sources.')+'</p><div class="grid">'+order.map((k,i)=>'<article><h2>'+t('标准 ','Rubric ')+'AB'[i]+'</h2><ol>'+criteria[k].map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol><details><summary>'+t('查看权重','Scoring weights')+'</summary>'+esc(weights[k])+'</details></article>').join('')+'</div>'+group(0)+group(1)+
 '<section class="card"><label><input id="agree" type="checkbox" '+(agreed?'checked':'')+'> '+t('我自愿参与，同意将这两项选择计入公开的单题汇总。','I agree to include both choices in the public totals for this case.')+'</label><p class="hint">'+t('仅用于交流。应用不记录身份和逐人答卷，汇总后无法单独撤回。人数较少时他人可能从票数变化推测选择。可选择只看解析。','For discussion only. The app retains no identity or individual ballot. Aggregated votes cannot be withdrawn. Changes in small totals may reveal choices. You may view the explanation without voting.')+'</p></section>'+
 '<div id="err" role="alert"></div><button class="go" id="submit">'+t('提交并查看解析','Vote and reveal')+'</button><button id="practice">'+t('只看解析，不计票','Reveal without voting')+'</button>';
 document.querySelectorAll('[type=radio]').forEach(b=>b.onchange=()=>answers[Number(b.name[1])]=b.value);
 $('agree').onchange=e=>agreed=e.target.checked;
 $('submit').onclick=send;
 $('practice').onclick=()=>{if(!waiting){agreed=false;done=true;draw();scrollTo(0,0)}};
}
let id;
async function send(){
 if(waiting||done)return;
 if(!answers.every(Boolean)||!agreed){$('err').textContent=t('请完成两次选择并勾选同意，或直接查看解析。','Choose twice and confirm consent, or reveal without voting.');return}
 const picks=answers.map(v=>v==='A'||v==='B'?submitted[order['AB'.indexOf(v)]]:v);
 const k='ch-review-once-v1';
 try{id=localStorage.getItem(k)||id}catch{}
 id=id||crypto.randomUUID().replaceAll('-','');
 try{localStorage.setItem(k,id)}catch{}
 waiting=true;document.querySelectorAll('main input,main button').forEach(b=>b.disabled=true);
 try{
  const r=await fetch(api+'/api/vote',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({field:'review',picks,id,agree:true}),signal:AbortSignal.timeout(20000)});
  const data=await r.json();if(!r.ok||!data.ok)throw Error();
  duplicate=data.retry;done=true;draw();scrollTo(0,0);
 }catch{draw();$('err').textContent=t('提交未确认，请重试。','Vote unconfirmed. Please retry.')}
 finally{waiting=false}
}
function summary(){
 const count=(m,item)=>results?.rows.find(r=>r.metric===m&&r.item===item)?.votes||0;
 const n=count('total','n');
 view.innerHTML='<div class="tag">CHEMHORIZON　/　LIVE</div><h1>'+t('评分细则盲评','Blind rubric review')+'</h1><p>'+t('单题偏好，不能推算整体一致率。请在投票之后展示。','One case cannot establish overall agreement. Show only after voting.')+'</p>'+
 (results?'<div class="big">'+n+t(' 份提交',n===1?' submission':' submissions')+'</div><div class="grid">'+['sound','adopt'].map((key,i)=>'<article><h2>'+title(i)+'</h2>'+[...submitted.map((v,j)=>[v,sources()[j]]),...extra(i).map(([v,z,e])=>[v,t(z,e)])].map(([k,s])=>'<div class="bar"><span>'+s+'</span><i><b style="width:'+100*count(key,k)/Math.max(1,n)+'%"></b></i><em>'+count(key,k)+'</em></div>').join('')+'</article>').join('')+'</div>':'')+'<p id="update" class="hint">'+t('每 3 秒刷新','Updates every 3 seconds')+'</p>';
}
async function refresh(){
 if(waiting||document.hidden)return;waiting=true;
 try{const r=await fetch(api+'/api/stats?field=review',{cache:'no-store',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error();results=await r.json();summary()}
 catch{$('update').textContent=t('数据暂不可用，正在重试。','Connection lost. Retrying.')}
 finally{waiting=false}
}
async function start(){
 if(!board&&location.hash){
  try{
   const encoded=location.hash.slice(1);
   if(encoded.length>10000)throw Error();
   const bytes=Uint8Array.from(atob(encoded.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
   const raw=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
   packet=JSON.parse(await new Response(raw).text());
   if(!['en','zh'].every(l=>packet[l]?.length===6&&packet[l][2]?.length===2))throw Error();
   history.replaceState(null,'',location.pathname+location.search);
  }catch{packet=null}
 }
 draw();
 if(board){refresh();setInterval(refresh,3000)}
}
start();
