'use strict';
const onlineBoard=(()=>{
 let cache=null,timer,seq=0,metric=0;
 const esc=v=>String(v).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
 return function show(kind,t,lang){
  const models=kind==='models',root=document.getElementById('view');
  const current=++seq;
  clearInterval(timer);
  const metrics=[['plan','科研规划','Planning'],['execute','科研执行','Execution'],['evidence','证据可靠性','Evidence']];
  const label=([,zh,en])=>t(zh,en);
  const tags={reference:t('专家参考量表','Expert rubric'),generated:t('DSR 量表','DSR rubric'),tie:t('相当','Equally sound'),both:t('均可','Either'),neither:t('均不合适','Neither'),unknown:t('无法判断','Unsure'),other:t('其他自填模型','Other write-ins')};
  const count=(n)=>n+t(' 份',n===1?' vote':' votes');
  const other=(models?'review.html':'./')+'?board&lang='+lang;
  const title=models?t('科研模型榜单','Research model rankings'):t('光化学盲评结果','Photochemistry review');
  const foot=t('每个 GitHub 账号每项限计一次。结果只反映参与者偏好，单题盲评无法推算论文的整体一致率。','One vote per account per poll. Preferences on a single question cannot establish overall rubric agreement.');
  function paint(){
   const d=cache?.[kind];
   const percent=(n,base)=>base?Math.round(100*n/base):0;
   const row=(name,n,base,note='',rank='')=>'<div class="score"><div><b>'+rank+esc(name)+'</b><span>'+n+t(' 票',n===1?' vote':' votes')+'　'+percent(n,base)+'%</span></div><div class="meter"><i style="width:'+percent(n,base)+'%"></i></div>'+note+'</div>';
   function chart(){
    if(!d)return '<p id="loadingTotals" class="hint">'+t('读取 GitHub 汇总中…','Loading GitHub totals…')+'</p>';
    if(!models)return '<div class="grid">'+[['sound',t('哪套在科学上更合理？','Which is more scientifically sound?'),['reference','generated','tie','unknown']],['adopt',t('更愿意采用哪套？','Which would you use?'),['reference','generated','both','neither','unknown']]].map(([k,q,list])=>'<article><h2>'+q+'</h2>'+(d.shown?list.map(v=>row(tags[v],d[k][v]||0,d.shown)).join(''):'<p class="hint">'+t('满 5 份后显示各选项票数。','Option counts appear after five ballots.')+'</p>')+'</article>').join('')+'</div>';
    const data=d[metrics[metric][0]];
    const entries=Object.keys(d.known).map(k=>[k,data[k]||0,d.known[k]]).sort((a,b)=>b[1]-a[1]||b[2]-a[2]);
    const n=entries.reduce((s,[,v])=>s+v,0);
    const tabs='<div class="switches">'+metrics.map((v,i)=>'<button data-m="'+i+'" aria-pressed="'+(i===metric)+'">'+label(v)+'</button>').join('')+'</div>';
    const list=entries.map(([name,v,f],i)=>row(tags[name]||name,v,n,'<small>'+t('熟悉该模型并首选它的人数','Votes among familiar participants')+'　'+v+' / '+f+'　·　'+percent(v,f)+'%</small>',v?'<em>'+String(1+entries.filter(e=>e[1]>v).length).padStart(2,'0')+'</em>':'')).join('');
    const names={chem:t('化学','Chemistry'),materials:t('材料','Materials'),life:t('生命科学','Life sciences'),medicine:t('医学','Medicine'),physics:t('物理','Physics'),math:t('数学','Mathematics'),cs:t('计算机与人工智能','Computing & AI'),eng:t('控制与工程','Engineering'),other:t('交叉学科','Interdisciplinary')};
    return '<article>'+tabs+'<h2>'+label(metrics[metric])+'　·　'+n+t(' 张首选票',n===1?' first choice':' first choices')+'</h2>'+(d.shown?'<p class="hint">'+t('条形长度表示该维度首选票占比，跳过不计。','Bars show the share of first choices, excluding skips.')+'</p>'+list:'<p>'+t('首批 5 票到齐后显示排名。你可以先参加投票。','Rankings will appear after five ballots. Add your vote to the first group.')+'</p>')+'</article>'+(d.shown?'<article><h2>'+t('研究方向','Fields represented')+'</h2>'+Object.entries(d.fields).sort((a,b)=>b[1]-a[1]).map(([k,n])=>row(names[k],n,d.shown)).join('')+'</article>':'');
   }
   root.innerHTML='<div class="row"><div><div class="tag">CHEMHORIZON　/　GITHUB</div><h1>'+title+'</h1></div><a class="jump" href="?lang='+lang+'">'+t('参加投票 →','Vote now →')+'</a></div>'+
    '<div class="boardlinks"><a href="'+other+'">'+(models?t('查看盲评结果','See blind review'):t('查看模型榜单','See model rankings'))+(cache?' · '+count(cache[models?'review':'models'].count):'')+' ↗</a></div>'+
    (d?'<section class="hero"><div><small>'+t('已收到','Received')+'</small><b>'+d.count+'</b></div><div><small>'+t('已纳入分布','Published')+'</small><b>'+d.shown+'</b></div><div><small>'+t('下一批进度','Next group')+'</small><b>'+(d.count-d.shown)+' / 5</b><div class="dots">'+Array.from({length:5},(_,i)=>'<i class="'+(i<d.count-d.shown?'on':'')+'"></i>').join('')+'</div></div></section>':'')+
    '<p class="hint">'+t('每收到 5 份有效票，公布一批汇总。尚未满 5 份的选票会保留。','Breakdowns update in batches of five. Pending votes carry forward.')+'</p>'+
    '<div class="row"><small id="syncstamp" role="status">'+(cache?.updated?t('统计更新于 ','Updated ')+new Date(cache.updated).toLocaleString(lang):'')+'</small><button id="reload">'+t('刷新结果','Refresh')+'</button></div>'+
    chart()+'<p class="hint">'+foot+'</p>';
   root.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{metric=+b.dataset.m;paint()});
   document.getElementById('reload').onclick=()=>load(true);
  }
  let busy=false;
  async function load(force=false){
   if(busy||current!==seq)return;
   busy=true;
   const status=document.getElementById('syncstamp');
   if(force)status.textContent=t('正在刷新…','Refreshing…');
   try{
    const val=await ballotBox.totals(force);
    if(current!==seq)return;
    if(!cache||Date.parse(val.updated)>=Date.parse(cache.updated))cache=val;
    paint();
   }catch{
    if(current===seq){
     document.getElementById('syncstamp').innerHTML=t('暂时无法更新，请重试。','Unable to refresh. Please retry.')+' <a href="'+ballotBox.git+'/blob/online-results/totals.json">GitHub ↗</a>';
     document.getElementById('loadingTotals')?.remove();
    }
   }finally{busy=false}
  }
  paint();load();timer=setInterval(()=>{if(!document.hidden)load()},90000);
 };
})();
