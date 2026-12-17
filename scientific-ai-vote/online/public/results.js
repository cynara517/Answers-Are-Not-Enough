'use strict';
const onlineBoard=(()=>{
 let cache=null,wx=null,wxError=false,timer,seq=0,metric=0;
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
   const g=cache?.[kind],w=wx?.[kind],d=sourcesBoard.merge(kind,g,w);
   const otherKind=models?'review':'models';
   const alt=sourcesBoard.merge(otherKind,cache?.[otherKind],wx?.[otherKind]);
   const late=wxError||w?.error||Date.now()-Date.parse(w?.checked)>3*3600000;
   const fmt=v=>new Date(v).toLocaleString(lang);
   const status=w?(late?t('微信同步延迟，保留上次汇总。','WeChat delayed. Last snapshot retained. '):'')+t('微信核对时间 ','WeChat checked ')+fmt(w.checked):wxError?t('微信数据暂不可用，当前仅显示 GitHub。','WeChat unavailable. Showing GitHub only.'):t('微信待接入','WeChat pending');
   const tile=(label,n)=>'<div><small>'+label+'</small><b>'+n+'</b></div>';
   const wxLink=models?'https://wj.qq.com/s2/29111267/yyso/':'https://wj.qq.com/s2/29111281/2h3k/';
   const source=g&&w?t('数据来源 · GitHub 和微信（腾讯问卷）','Sources · GitHub and WeChat (Tencent Survey)'):g?'GitHub':w?t('微信（腾讯问卷）','WeChat (Tencent Survey)'):'';
   const reminder=Date.now()>=Date.parse('2027-12-03T12:00:00Z')&&Date.parse(w?.checked)<Date.parse('2027-12-17T12:30:00Z')?t('请管理员核对腾讯问卷统计分享有效期。','Please verify the Tencent chart expiration date.'):'';
   const percent=(n,base)=>base?Math.round(100*n/base):0;
   const row=(name,n,base,note='',rank='')=>'<div class="score"><div><b>'+rank+esc(name)+'</b><span>'+n+t(' 票',n===1?' vote':' votes')+'　'+percent(n,base)+'%</span></div><div class="meter"><i style="width:'+percent(n,base)+'%"></i></div>'+note+'</div>';
   function chart(){
    if(!d)return '<p id="loadingTotals" class="hint">'+t('读取 GitHub 汇总中…','Loading GitHub totals…')+'</p>';
    if(!models)return '<div class="grid">'+[['sound',t('哪套在科学上更合理？','Which is more scientifically sound?'),['reference','generated','tie','unknown']],['adopt',t('更愿意采用哪套？','Which would you use?'),['reference','generated','both','neither','unknown']]].map(([k,q,list])=>'<article><h2>'+q+'</h2>'+(d.shown?list.map(v=>row(tags[v],d[k][v]||0,d.shown)).join(''):'<p class="hint">'+t('任一渠道满 5 份后显示各选项票数。','Option counts appear after five ballots from one source.')+'</p>')+'</article>').join('')+'</div>';
    const data=d[metrics[metric][0]];
    const entries=Object.keys(d.known).map(k=>[k,data[k]||0,d.known[k]]).sort((a,b)=>b[1]-a[1]||b[2]-a[2]);
    const n=entries.reduce((s,[,v])=>s+v,0);
    const tabs='<div class="switches">'+metrics.map((v,i)=>'<button data-m="'+i+'" aria-pressed="'+(i===metric)+'">'+label(v)+'</button>').join('')+'</div>';
    const list=entries.map(([name,v,f],i)=>row(tags[name]||name,v,n,'<small>'+t('熟悉该模型并首选它的人数','Votes among familiar participants')+'　'+v+' / '+f+'　·　'+percent(v,f)+'%</small>',v?'<em>'+String(1+entries.filter(e=>e[1]>v).length).padStart(2,'0')+'</em>':'')).join('');
    const names={chem:t('化学','Chemistry'),materials:t('材料','Materials'),life:t('生命科学','Life sciences'),medicine:t('医学','Medicine'),physics:t('物理','Physics'),math:t('数学','Mathematics'),cs:t('计算机与人工智能','Computing & AI'),eng:t('控制与工程','Engineering'),other:t('交叉学科','Interdisciplinary')};
    return '<article>'+tabs+'<h2>'+label(metrics[metric])+'　·　'+n+t(' 张首选票',n===1?' first choice':' first choices')+'</h2>'+(d.shown?'<p class="hint">'+t('条形长度表示该维度首选票占比，跳过不计。','Bars show the share of first choices, excluding skips.')+'</p>'+list:'<p>'+t('任一渠道满 5 票后显示排名。','Rankings will appear after five ballots from one source. Add your vote to the first group.')+'</p>')+'</article>'+(d.shown?'<article><h2>'+t('研究方向','Fields represented')+'</h2>'+Object.entries(d.fields).sort((a,b)=>b[1]-a[1]).map(([k,n])=>row(names[k],n,d.shown)).join('')+'</article>':'');
   }
   root.innerHTML='<div class="row"><div><div class="tag">CHEMHORIZON　/　'+t('投票汇总','POLL RESULTS')+'</div><h1>'+title+'</h1></div><a class="jump" href="?lang='+lang+'">'+t('参加投票 →','Vote now →')+'</a></div>'+
    '<div class="boardlinks"><a rel="noreferrer" href="'+wxLink+'">'+t('用微信投票','Vote via Tencent Survey')+' ↗</a>　·　<a href="'+other+'">'+(models?t('查看盲评结果','See blind review'):t('查看模型榜单','See model rankings'))+(alt?' · '+count(alt.count):'')+' ↗</a></div>'+
    (d?'<section class="hero">'+tile(g&&w?t('合计票次','Total ballots'):t('可用票次','Available'),d.count)+tile(t('已纳入分布','Published'),d.shown)+tile(t('待公布','Pending'),d.count-d.shown)+'</section>':'')+
    '<p class="hint"><strong>'+source+'</strong><br>'+t('两端分别累计至少 5 份新票后更新选项分布。合计按票次统计，不做跨平台去重。','Each source publishes distributions after at least five new submissions. Totals count ballots, without cross-platform deduplication.')+'</p>'+
    '<small role="status">'+(d?status:'')+' '+reminder+'</small>'+
    '<div class="row"><small id="syncstamp" role="status">'+(cache?.updated?t('GitHub 更新于 ','GitHub updated ')+new Date(cache.updated).toLocaleString(lang):'')+'</small><button id="reload">'+t('刷新结果','Refresh')+'</button></div>'+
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
    const wechat=sourcesBoard.read().then(data=>{
     if(current!==seq)return;
     wxError=false;
     wx=wx||{};
     for(const k of ['models','review'])if(data[k]&&(!wx[k]||Date.parse(data[k].checked)>=Date.parse(wx[k].checked)))wx[k]=data[k];
    }).catch(()=>{if(current===seq)wxError=true});
    const val=await ballotBox.totals(force).catch(()=>null);
    if(current!==seq)return;
    if(val&&(!cache||Date.parse(val.updated)>=Date.parse(cache.updated)))cache=val;
    if(val&&wx)paint();
    await wechat;
    if(current!==seq)return;
    paint();
    if(!val)throw Error('GitHub unavailable');

   }catch{
    if(current===seq){
     document.getElementById('syncstamp').innerHTML=t('GitHub 暂时无法更新，请重试。','GitHub unavailable. Please retry.')+' <a href="'+ballotBox.git+'/blob/online-results/totals.json">GitHub ↗</a>';
     document.getElementById('loadingTotals')?.remove();
    }
   }finally{busy=false}
  }
  paint();load();timer=setInterval(()=>{if(!document.hidden)load()},90000);
 };
})();
