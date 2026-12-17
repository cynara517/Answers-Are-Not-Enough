'use strict';
const onlineBoard=(()=>{
 let cache=null,timer,seq=0,metric=0,health=null,healthAt=0;
 async function lastSync(force){
  if(!force&&Date.now()-healthAt<240000)return health;
  healthAt=Date.now();
  try{
   const res=await fetch('https://api.github.com/repos/cynara517/Answers-Are-Not-Enough/actions/workflows/wechat-survey.yml/runs?branch=main&per_page=10',{
    credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(5500)
   });
   if(!res.ok)return health;
   const runs=(await res.json()).workflow_runs.filter(r=>r.status==='completed');
   const ok=runs.find(r=>r.conclusion==='success');
   if(ok&&Number.isFinite(Date.parse(ok.updated_at))){
    health={time:ok.updated_at,failed:runs[0].conclusion==='failure'};
    healthAt=Date.now();
   }
  }catch{/* Keep the last validated timestamp when the public API is rate limited. */}
  return health;
 }
 const esc=v=>String(v).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
 return function show(kind,t,lang){
  const models=kind==='models',root=document.getElementById('view');
  const current=++seq;
  clearInterval(timer);
  const metrics=[['plan','科研规划','Planning'],['execute','科研执行','Execution'],['evidence','证据可靠性','Evidence']];
  const label=([,zh,en])=>t(zh,en);
  const tags={reference:t('专家参考量表','Expert rubric'),generated:t('DSR 量表','DSR rubric'),tie:t('相当','Equally sound'),both:t('均可','Either'),neither:t('均不合适','Neither'),unknown:t('无法判断','Unsure'),other:t('其他模型','Other models')};
  const count=(n)=>n+t(' 份',n===1?' vote':' votes');
  const other=(models?'review.html':'./')+'?board&lang='+lang;
  const title=models?t('科研模型榜单','Research model rankings'):t('光化学盲评结果','Photochemistry review');
  const foot=t('每个 GitHub 账号每项限计一次。结果只反映参与者偏好，单题盲评无法推算论文的整体一致率。','One vote per GitHub account per poll. Preferences on a single question cannot establish overall rubric agreement.');
  function paint(){
   const totals=cache?.combined||cache;
   const d=totals?.[kind],alt=totals?.[models?'review':'models'];
   const checked=health?.time&&Date.parse(health.time)>=Date.parse(d?.checked)?health.time:d?.checked;
   const late=d?.error||health?.failed||Date.now()-Date.parse(checked)>15*60000;
   const fmt=v=>new Date(v).toLocaleString(lang);
   const status=d?.checked?(late?t('暂未确认新的微信同步，显示上次汇总。','No recent sync confirmed. Showing saved totals. '):'')+(health?.time===checked?t('最近成功同步 ','Last successful sync '):t('微信汇总记录于 ','WeChat snapshot '))+fmt(checked):t('等待微信汇总','Awaiting WeChat snapshot');
   const tile=(label,n)=>'<div><small>'+label+'</small><b>'+n+'</b></div>';
   const wxLink=models?'https://wj.qq.com/s2/29111267/yyso/':'https://wj.qq.com/s2/29111281/2h3k/';
   const source=d?.checked?t('数据来源 · GitHub 和微信（腾讯问卷）','Sources · GitHub and WeChat (Tencent Survey)'):'GitHub';
   const reminder=Date.now()>=Date.parse('2027-12-03T12:00:00Z')&&Date.parse(d?.checked)<Date.parse('2027-12-17T12:30:00Z')?t('请管理员核对腾讯问卷统计分享有效期。','Please verify the Tencent chart expiration date.'):'';
   const percent=(n,base)=>base?Math.round(100*n/base):0;
   const row=(name,n,base,note='',rank='')=>'<div class="score"><div><b>'+rank+esc(name)+'</b><span>'+n+t(' 票',n===1?' vote':' votes')+'　'+percent(n,base)+'%</span></div><div class="meter"><i style="width:'+percent(n,base)+'%"></i></div>'+note+'</div>';
   function chart(){
    if(!d)return '<p id="loadingTotals" class="hint">'+t('读取 GitHub 汇总中…','Loading GitHub totals…')+'</p>';
    if(!models)return '<div class="grid">'+[['sound',t('哪套在科学上更合理？','Which is more scientifically sound?'),['reference','generated','tie','unknown']],['adopt',t('更愿意采用哪套？','Which would you use?'),['reference','generated','both','neither','unknown']]].map(([k,q,list])=>'<article><h2>'+q+'</h2>'+(d.shown?list.map(v=>row(tags[v],d[k][v]||0,d.shown)).join(''):'<p class="hint">'+t('两端合计满 5 份后显示各选项票数。','Option counts appear after five ballots across both channels.')+'</p>')+'</article>').join('')+'</div>';
    const data=d[metrics[metric][0]];
    const entries=Object.keys(d.known).map(k=>[k,data[k]||0,d.known[k]]).sort((a,b)=>b[1]-a[1]||b[2]-a[2]);
    const n=entries.reduce((s,[,v])=>s+v,0);
    const tabs='<div class="switches">'+metrics.map((v,i)=>'<button data-m="'+i+'" aria-pressed="'+(i===metric)+'">'+label(v)+'</button>').join('')+'</div>';
    const list=entries.map(([name,v,f],i)=>row(tags[name]||name,v,n,'<small>'+t('首选票数 / 熟悉该模型的票数','First choices / familiar ballots')+'　'+v+' / '+f+'　·　'+percent(v,f)+'%</small>',v?'<em>'+String(1+entries.filter(e=>e[1]>v).length).padStart(2,'0')+'</em>':'')).join('');
    const names={chem:t('化学','Chemistry'),materials:t('材料','Materials'),life:t('生命科学','Life sciences'),medicine:t('医学','Medicine'),physics:t('物理','Physics'),math:t('数学','Mathematics'),cs:t('计算机与人工智能','Computing & AI'),eng:t('控制与工程','Engineering'),other:t('交叉学科','Interdisciplinary')};
    const fieldTitle=t('研究方向','Fields represented')+' · '+d.shown+' / '+d.count+t(' 票已公布',' ballots published');
    const fieldNote=t('按已公布的 GitHub 和微信模型票统计，每票一个方向。','One field per published model ballot from GitHub and WeChat.')+
     (d.count>d.shown?t('另有 '+(d.count-d.shown)+' 票已计入合计，将随下一批排名一起公布。',' '+(d.count-d.shown)+' more are in the total and will appear with the next ranking update.'):'');
    return '<article>'+tabs+'<h2>'+label(metrics[metric])+'　·　'+(d.shown?n+t(' 张首选票',n===1?' first choice':' first choices'):t('排名待公布','Rankings pending'))+'</h2>'+(d.shown?'<p class="hint">'+t('条形长度表示该维度首选票占比，跳过不计。','Bars show the share of first choices, excluding skips.')+'</p>'+list:'<p>'+t('两端合计满 5 票后显示排名。','Rankings appear after five ballots across both channels.')+'</p>')+'</article>'+(d.shown?'<article><h2>'+fieldTitle+'</h2><p class="hint">'+fieldNote+'</p>'+Object.entries(d.fields).sort((a,b)=>b[1]-a[1]).map(([k,n])=>row(names[k],n,d.shown)).join('')+'</article>':'');
   }
   root.innerHTML='<div class="row"><div><div class="tag">CHEMHORIZON　/　'+t('投票汇总','POLL RESULTS')+'</div><h1>'+title+'</h1></div><a class="jump" href="?lang='+lang+'">'+t('参加投票 →','Vote now →')+'</a></div>'+
    '<div class="boardlinks"><a rel="noreferrer" href="'+wxLink+'">'+t('用微信投票','Vote via Tencent Survey')+' ↗</a>　·　<a href="'+other+'">'+(models?t('查看盲评结果','See blind review'):t('查看模型榜单','See model rankings'))+(alt?' · '+count(alt.count):'')+' ↗</a></div>'+
    (d?'<section class="hero">'+tile(d?.checked?t('合计票次','Total ballots'):t('可用票次','Available'),d.count)+tile(t('已纳入分布','Published'),d.shown)+tile(t('待公布','Pending'),d.count-d.shown)+'</section>':'')+
    '<p class="hint"><strong>'+source+'</strong><br>'+t('本项投票合并两个渠道，每新增至少 5 票就更新选项分布。按票次统计，不跨平台去重。','Each poll updates its breakdown after at least five new ballots across both channels. Totals count ballots, without cross-platform deduplication.')+'</p>'+
    (d&&d.count>d.shown?'<p class="hint">'+t('合计已包含待公布的 '+(d.count-d.shown)+' 票，再收 '+Math.max(0,5-d.count+d.shown)+' 票更新分布。','The total includes '+(d.count-d.shown)+' pending. '+Math.max(0,5-d.count+d.shown)+' more needed to update the breakdown.')+'</p>':'')+
    '<small role="status">'+(d?status:'')+' '+reminder+'</small>'+
    '<div class="row"><small id="syncstamp" role="status">'+(cache?.updated?t('汇总文件更新于 ','Snapshot updated ')+new Date(cache.updated).toLocaleString(lang):'')+'</small><button id="reload">'+t('刷新已同步结果','Refresh saved totals')+'</button></div>'+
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
    const check=lastSync(force);
    const val=await ballotBox.totals(force);
    if(current!==seq)return;
    if(!cache||Date.parse(val.updated)>=Date.parse(cache.updated))cache=val;
    paint();
    await check;
    if(current===seq)paint();
   }catch{
    if(current===seq){
     document.getElementById('syncstamp').innerHTML=t('暂时无法更新合计，请重试。','Totals unavailable. Please retry.')+' <a href="'+ballotBox.git+'/blob/online-results/totals.json">GitHub ↗</a>';
     document.getElementById('loadingTotals')?.remove();
    }
   }finally{busy=false}
  }
  paint();load(true);timer=setInterval(()=>{if(!document.hidden)load()},60000);
 };
})();
