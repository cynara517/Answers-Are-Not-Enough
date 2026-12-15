'use strict';
const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search),board=query.has('board');
const api=location.hostname==='cynara517.github.io'?'https://chemhorizon-vote.fairynote32768.chatgpt.site':'';
let lang=query.get('lang');
try{lang=lang||localStorage.getItem('ch-language')}catch{}
if(!['zh','en'].includes(lang))lang=navigator.language.startsWith('en')?'en':'zh';
const t=(zh,en)=>lang==='en'?en:zh;
const fields=[['chem','化学','Chemistry'],['materials','材料','Materials science'],['life','生命科学','Life sciences'],['medicine','医学','Medicine'],['physics','物理','Physics'],['math','数学','Mathematics'],['cs','计算机与人工智能','Computer science & AI'],['eng','控制与工程','Control & engineering'],['other','其他交叉学科','Other interdisciplinary fields']];
const dimensions=[['plan','科研规划','Research planning','谁最会设计研究方案？','Which designs the best research plan?'],['execute','科研执行','Research execution','谁最能用好工具完成任务？','Which uses tools most effectively?'],['evidence','证据可靠性','Evidence reliability','谁最会核对证据、发现错误？','Which checks evidence and spots errors best?']];
const escapeText=value=>String(value).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let custom=[],draft='',searchTerm='',models=[],field=board?'all':'',known=[],picks=['','',''],metric='plan',day='all',agree=false,busy=false,done=false,last=null,seq=0,pending=false;
const option=(value,label,selected)=>'<option value="'+escapeText(value)+'" '+(value===selected?'selected':'')+'>'+escapeText(label)+'</option>';
const select=(id,title,parts,selected)=>'<select id="'+id+'" aria-label="'+title+'">'+parts.map(([v,z,e])=>option(v,t(z,e),selected)).join('')+'</select>';
function draw(){
 document.documentElement.lang=t('zh-CN','en');
 $('poll').textContent=t('科研模型投票','Model vote');
 $('review').textContent=t('评分细则盲评','Blind review');
 $('review').href='https://cynara517.github.io/Answers-Are-Not-Enough/review.html?lang='+lang;
 $('live').textContent=t('实时看板','Live results');
 $(board?'live':'poll').className='active';
 document.title='ChemHorizon · '+$(board?'live':'poll').textContent;
 $('poll').href='?lang='+lang;
 $('live').href='?board&lang='+lang;
 document.querySelectorAll('[data-lang]').forEach(b=>{
  b.setAttribute('aria-pressed',b.dataset.lang===lang);
  b.onclick=()=>{lang=b.dataset.lang;try{localStorage.setItem('ch-language',lang)}catch{}
    query.set('lang',lang);history.replaceState(null,'','?'+query);draw()};
 });
 if(board)dashboard();else poll();
}
function poll(){
 if(done==='duplicate'){$('view').innerHTML='<h1>'+t('这台设备今天已提交过投票。','This device has already voted today.')+'</h1><p>'+t('原投票已保留，未重复计票。','The first vote was kept. No extra vote was counted.')+'</p><a href="'+$('live').href+'">'+$('live').textContent+'</a>';return}
 if(done){
  $('view').innerHTML='<div class="tag">CHEMHORIZON</div><h1>'+t('投票已计入，感谢参与！','Vote counted. Thank you!')+'</h1><div class="card">'+dimensions.map(([k,z,e],i)=>'<p>'+t(z,e)+'　<strong>'+escapeText(picks[i]||t('跳过','Skipped'))+'</strong></p>').join('')+'</div><a class="go" style="display:block;text-align:center" href="'+$('live').href+'">'+t('查看实时看板','View live results')+'</a>';return;
 }
 const boxes=list=>'<div class="choices">'+list.map(m=>'<label class="choice"><input type="checkbox" name="model" value="'+escapeText(m)+'" '+(known.includes(m)?'checked':'')+'><span>'+escapeText(m)+'</span></label>').join('')+'</div>';
 $('view').innerHTML='<div class="tag">CHEMHORIZON　/　COMMUNITY POLL</div><h1>'+t('做科研，你最信任哪个模型？','Which AI model do you trust most for research?')+'</h1><p class="subtitle">'+t('请根据自己领域的科研经验投票。每项只选一个模型，拿不准的可以跳过。','Vote from your own experience. Pick one model per question and skip any you are unsure about.')+'</p>'+
 '<section class="card"><h2>'+t('你的研究方向','Your field')+'</h2>'+select('field',t('方向','Field'),[['','选择一个方向','Choose a field'],...fields],field)+'</section>'+
 '<section class="card"><h2>'+t('你用过或熟悉哪些模型？','Which models have you used or are familiar with?')+'</h2><input type="search" class="model-search" id="model-search" aria-label="'+t('搜索模型','Search models')+'" placeholder="'+t('搜索模型，如 GPT-6.3 或 Gemini Neon','Search models, e.g. GPT-6.3 or Gemini Neon')+'"><p id="no-match" hidden>'+t('没找到？可在下方添加自定义模型。','No match. Add your model below.')+'</p><p class="hint">'+t('论文评测的八个模型 · 可多选','Eight models in the study · Choose all that apply')+'</p>'+boxes(models.slice(0,8))+'<p class="hint">'+t('其他版本与系列 · 可多选','Other versions and families · Choose all that apply')+'</p>'+boxes(models.slice(8))+
 '<div class="writein"><label for="custom">'+t('自定义模型','Add a model')+'</label><p class="hint">'+t('填入模型名称和版本，添加后自动勾选。模型名会公开，请勿填写个人信息。','Enter a model and version. It will be selected automatically. Names appear publicly. Do not enter personal information.')+'</p>'+
 '<form id="add-model"><input class="model-search" id="custom" maxlength="48" autocomplete="off" placeholder="'+t('模型名称和版本','Model name and version')+'"><button type="submit">'+t('添加','Add')+'</button></form><p role="status" class="hint" id="name-status"></p>'+boxes(custom)+'</div></section>'+
 '<section class="card"><h2>'+t('从勾选的模型中选出各项第一名','Your top choice for each question')+'</h2><div class="cols" id="choices"></div></section>'+
 '<section class="card"><label id="consent"><input type="checkbox" id="agree" '+(agree?'checked':'')+'> '+t('我自愿参与，同意按日期和领域公开汇总结果。','I agree to contribute to public totals by date and field.')+'</label><p class="hint">'+t('同一浏览器每天计票一次。应用不要求登录，不保存逐人答卷。计票后无法单独撤回。人数较少时，他人可能从统计变化推测你的选择。','One vote per browser per day. No login or individual response records. Aggregated votes cannot be withdrawn. In small groups, changes in totals may reveal your choices.')+'</p></section><div id="err" role="alert"></div><button id="send" class="go">'+t('提交投票','Submit vote')+'</button>';
 const search=$('model-search');
 search.value=searchTerm;
 search.oninput=()=>{
  searchTerm=search.value;
  const words=searchTerm.normalize('NFKC').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const normalize=s=>s.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
  let shown=0;
  for(const group of view.querySelectorAll('.choices')){
   let visible=0;
   for(const el of group.querySelectorAll('.choice')){
    const name=normalize(el.textContent);
    el.hidden=!words.every(w=>name.includes(w));
    if(!el.hidden)visible++;
   }
   group.hidden=!visible;
   if(!group.closest('.writein'))group.previousElementSibling.hidden=!visible;
   shown+=visible;
  }
  $('no-match').hidden=shown>0;
 };
 search.oninput();
 $('custom').value=draft;
 $('custom').oninput=e=>draft=e.target.value;
 $('add-model').onsubmit=e=>{
  e.preventDefault();
  if(busy)return;
  const name=modelNames.resolve($('custom').value,[...models,...custom]);
  if(!name){$('name-status').textContent=t('请填写有效模型名，最多 48 个字符，不含网址或联系方式。','Enter a valid model name up to 48 characters, without links or contact details.');return}
  const existing=models.includes(name)||custom.includes(name);
  if(!existing&&custom.length>=modelNames.limit){
    const replace=custom.findIndex(m=>!known.includes(m));
    if(replace<0){$('name-status').textContent=t('最多同时补充 8 个模型，请先取消一个勾选。','Uncheck a custom model before adding more than eight.');return}
    custom.splice(replace,1);
  }
  if(!existing)custom.push(name);
  if(!known.includes(name))known.push(name);
  draft='';searchTerm='';poll();
  $('name-status').textContent=(existing?t('已选中已有模型 ','Selected existing model '):t('已添加并选中 ','Added and selected '))+name;
  $('custom').focus({preventScroll:true});
 };
 $('field').onchange=e=>field=e.target.value;
 $('agree').onchange=e=>agree=e.target.checked;
 document.querySelectorAll('[name=model]').forEach(el=>el.onchange=()=>{
  known=Array.from(document.querySelectorAll('[name=model]:checked'),el=>el.value);
  picks=picks.map(v=>known.includes(v)?v:'');choices();
 });
 choices();$('send').onclick=send;$('send').disabled=busy;
}
function choices(){
 $('choices').innerHTML=dimensions.map(([k,z,e,q,r],i)=>'<div><strong>'+t(z,e)+'</strong><p>'+t(q,r)+'</p>'+select(k,t(z,e),[known.length?['','不确定，跳过','Unsure / skip']:['','请先勾选模型','Select models first'],...known.map(m=>[m,m,m])],picks[i])+'</div>').join('');
 dimensions.forEach(([k],i)=>{$(k).disabled=!known.length;$(k).onchange=e=>picks[i]=e.target.value});
}
let receipt;
function key(){
 if(receipt)return receipt;
 const storageKey='ch-vote-'+new Date(Date.now()+28800000).toISOString().slice(0,10);
 try{receipt=localStorage.getItem(storageKey)}catch{}
 if(!receipt){receipt=crypto.randomUUID().replaceAll('-','');try{localStorage.setItem(storageKey,receipt)}catch{}}
 return receipt;
}
async function send(){
 if(busy||done)return;
 if(draft.trim()){
  $('name-status').textContent=t('请先点“添加”，或清空输入框。','Add the pending model or clear the input first.');$('custom').focus();return;
 }
 if(!field||!picks.some(Boolean)||!agree){
  $('err').textContent=t('请选择研究方向、至少投一项并勾选自愿参与。','Choose your field, vote on at least one question and confirm consent.');return;
 }
 busy=true;document.querySelectorAll('main input,main select,button').forEach(el=>el.disabled=true);
 try{
  const response=await fetch(api+'/api/vote',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:key(),field,known,picks,agree}),signal:AbortSignal.timeout(15000)});
  const data=await response.json();if(!response.ok||!data.ok)throw Error();
  done=data.retry?'duplicate':true;draw();scrollTo(0,0);

 }catch{busy=false;draw();$('err').textContent=t('提交未确认。请检查连接后重试，同一请求不会重复计票。','Submission unconfirmed. Check your connection and retry. Retries are counted only once.')}
 finally{document.querySelectorAll('[data-lang]').forEach(el=>el.disabled=false)}
}
function dashboard(){
 $('view').innerHTML='<div class="row"><div><div class="tag">'+t('LIVE　/　每 3 秒更新','LIVE　/　Updates every 3 seconds')+'</div><h1>'+t('科研模型投票看板','Research model rankings')+'</h1><p class="hint">'+t('按首选票数排名。结果反映参与者偏好，不代表基准测试成绩。','Ranked by first-choice votes. These are preferences, not benchmark scores.')+'</p></div><div id="qr"><img src="./vote.svg" alt="'+t('扫码投票','Vote by QR code')+'"><strong>'+t('扫码投票','Scan to vote')+'</strong></div></div>'+
 '<div class="card row" id="filters">'+select('metric',t('维度','Dimension'),dimensions,metric)+select('field',t('领域','Field'),[['all','全部领域','All fields'],...fields],field)+select('day',t('日期','Date'),[['all','全部日期','All dates'],['today','今天','Today'],['2026-12-18','论坛当天 · 12 月 18 日','Forum day · Dec 18']],day)+'</div><div id="graph"></div><div id="status" class="hint" role="status"></div>';
 $('metric').onchange=e=>{metric=e.target.value;if(last)plot()};
 $('field').onchange=e=>{field=e.target.value;reset()};
 $('day').onchange=e=>{day=e.target.value;reset()};
 if(last)plot();refresh();
}
function reset(){last=null;$('graph').innerHTML='';$('status').textContent='';refresh()}
async function refresh(){
 const current=++seq;pending=true;
 try{
  const r=await fetch(api+'/api/stats?'+new URLSearchParams({field,day}),{cache:'no-store',signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw Error();const data=await r.json();if(current!==seq)return;
  last=data;plot();$('status').textContent=t('更新于 ','Updated ')+new Date().toLocaleTimeString(lang);
 }catch{if(current===seq)$('status').textContent=t('连接中断，正在重试。显示的结果可能已过期。','Connection lost. Retrying. Results may be stale.')}finally{if(seq===current)pending=false}
}
function plot(){
 const count=(k,m)=>last.rows.find(r=>r.metric===k&&r.item===m)?.votes||0;
 const total=count('total','n');
 const entries=new Set([...models,...last.rows.filter(r=>r.metric==='known').map(r=>r.item)]);
 const list=[...entries].map(m=>[m,count(metric,m),count('known',m)]).filter(x=>x[2]).sort((a,b)=>b[1]-a[1]);
 const votes=list.reduce((s,x)=>s+x[1],0),top=list[0]?.[1]||1;
 const label=dimensions.find(x=>x[0]===metric);
 let html='<div id="countline" class="row"><div><span class="big">'+total+'</span> '+t('份提交',total===1?'submission':'submissions')+'</div><span class="hint">'+t('熟悉人数包括了解但未使用过的人。','Familiarity includes people without hands-on use.')+'</span></div>';
 html+='<div class="rank"><article><h2>'+t(label[1],label[2])+' · '+votes+t(' 票',votes===1?' vote':' votes')+'</h2>'+(votes?list.map(([m,n])=>'<div class="bar"><span>'+escapeText(m)+'</span><i><b style="width:'+n*100/top+'%"></b></i><em>'+n+'</em></div>').join(''):'<p>'+t('该维度还没有投票。','No votes in this category yet.')+'</p>')+'</article><article><h2>'+t('熟悉者中的推荐比例','Share of familiar voters who chose each model')+'</h2><table><tr><th>'+t('模型','Model')+'</th><th>'+t('选择 / 熟悉','Votes / Familiar')+'</th><th>'+t('比例','Share')+'</th></tr>'+list.map(([m,n,b])=>'<tr><td>'+escapeText(m)+'</td><td>'+n+' / '+b+'</td><td>'+Math.round(100*n/b)+'%</td></tr>').join('')+'</table></article></div>';
 const days=last.days;let sum=0;
 const points=days.map(({day,n},i)=>[30+690*i/Math.max(days.length-1,1),122-102*(sum+=n)/Math.max(1,total),day,sum]);
 html+='<article><h2>'+t('累计提交量','Cumulative submissions')+'</h2>'+(days.length<2?'<p>'+ (days.length?days[0].day+' · '+total:t('等待首次提交','Waiting for the first vote'))+'</p>':'<svg viewBox="0 0 750 165"><polyline fill="none" stroke="#087269" stroke-width="3" points="'+points.map(p=>p.slice(0,2).join(',')).join(' ')+'"/>'+points.map(([x,y,d,n])=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="#154d73"><title>'+d+' · '+n+'</title></circle>').join('')+'<text x="25" y="155">'+days[0].day+'</text><text x="725" y="155" text-anchor="end">'+days.at(-1).day+'</text></svg>')+'</article>';
 $('graph').innerHTML=html;
}
fetch('./models.json?v=20261215b',{cache:'no-cache'}).then(r=>r.json()).then(data=>{
 models=data;draw();
 if(board)setInterval(()=>{if(!document.hidden&&!pending)refresh()},3000);
}).catch(()=>{$('view').textContent=t('页面加载失败，请刷新。','Loading failed. Please reload.')});
