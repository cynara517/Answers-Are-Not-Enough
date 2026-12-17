'use strict';
const ballotBox=(()=>{
 const repo='cynara517/Answers-Are-Not-Enough';
 const git='https://github.com/'+repo;
 const raw='https://raw.githubusercontent.com/'+repo+'/';
 const enc=new TextEncoder();
 const hex=buf=>Array.from(new Uint8Array(buf),b=>b.toString(16).padStart(2,'0')).join('');
 async function read(src,headers={}){
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),10000);
  try{
   const res=await fetch(src,{headers,signal:ctrl.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
   if(!res.ok)throw Error('Network');
   return await res.json();
  }finally{clearTimeout(timer)}
 }
 async function totals(manual=false){
  const readTotals=async(src,headers)=>{
   const r=await read(src,headers);
   if(r.version!==1||!r.combined?.models||!r.combined?.review||!r.receipts||!Number.isFinite(Date.parse(r.updated)))throw Error('Invalid totals');
   return r;
  };
  const api=()=>readTotals('https://api.github.com/repos/'+repo+'/contents/totals.json?ref=online-results',{Accept:'application/vnd.github.raw+json'});
  // The two paths share a branch but caches expire independently. Never sum copies.
  const mirrors=['refs/heads/online-results','online-results'].map(ref=>readTotals(raw+ref+'/totals.json'));
  if(manual)mirrors.push(api());
  const copies=(await Promise.allSettled(mirrors)).filter(r=>r.status==='fulfilled').map(r=>r.value);
  if(!copies.length){if(!manual)return api();throw Error('Totals unavailable')}
  return copies.sort((a,b)=>Date.parse(b.updated)-Date.parse(a.updated))[0];
 }
 const intro=t=>'<div class="boardlinks"><a rel="noreferrer" href="'+(location.pathname.endsWith('review.html')?'https://wj.qq.com/s2/29111281/2h3k/':'https://wj.qq.com/s2/29111267/yyso/')+'">'+t('用微信填写腾讯问卷，无需 GitHub 登录 ↗','Vote via Tencent Survey without GitHub (Chinese) ↗')+'</a></div>'+'<div class="note">'+t('登录 GitHub 即可参加。你的账号和加密选票会公开，具体选择由 GitHub Actions 解密计票。每个账号每项限一次。两端合计每新增至少 5 票更新分布。','Sign in to GitHub to vote. Your account and encrypted ballot are public. GitHub Actions decrypts for counting. One vote per poll per account. Breakdowns update after at least five new votes across both channels.')+'</div>';
 const policy=t=>t('请在 GitHub 点 Create 确认，不要修改预填内容。仓库管理者能控制计票程序。小样本中仍可能推测个人偏好。','Click Create on GitHub without editing the prefilled text. Repository administrators control the counting workflow. Small samples may still reveal preferences.');
 async function prepare(field,known,picks,catalog){
  const index=v=>v?catalog.indexOf(v):null;
  const vote=field==='review'?[1,field,null,picks]:[1,field,[...new Set(known.map(index))],picks.map(index)];
  const key=await crypto.subtle.importKey('jwk',await read('./vote-key.json?v=1'),{name:'RSA-OAEP',hash:'SHA-256'},false,['encrypt']);
  const data=await crypto.subtle.encrypt({name:'RSA-OAEP'},key,enc.encode(JSON.stringify(vote)));
  const body=btoa(String.fromCharCode(...new Uint8Array(data))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  const hash=hex(await crypto.subtle.digest('SHA-256',enc.encode(body)));
  const link=git+'/issues/new?'+new URLSearchParams({title:'[ChemHorizon vote] '+hash.slice(0,12),body:'CHV1.'+body});
  return {link,hash};
 }
 async function open(...args){
  const tab=window.open('about:blank','_blank');
  if(tab)tab.opener=null;
  try{
   const ticket=await prepare(...args);
   if(tab&&!tab.closed)tab.location.replace(ticket.link);
   return ticket;
  }catch(e){tab?.close();throw e}
 }
 function receipt(ticket,t){
  const root=document.getElementById('view');
  root.innerHTML='<div class="tag">CHEMHORIZON　/　GITHUB</div><h1>'+t('还差一步，请在 GitHub 确认','One last step on GitHub')+'</h1><section class="card"><p>'+t('在 GitHub 新页面登录，保留标题和密文，点绿色 Create（创建）按钮。看到新建的 Issue 编号后再回这里核对。','Sign in, keep the title and encrypted text unchanged, and click Create. Return here after GitHub gives you an issue number.')+'</p><a class="go action" id="confirm" rel="noopener noreferrer" target="_blank">'+t('打开 GitHub 确认页 ↗','Open GitHub confirmation ↗')+'</a><p class="hint">'+t('已创建的选票不用再次提交。自动关闭表示程序处理过该请求。','Already created an issue? Do not submit it again. Automatic closure means the request was processed.')+'</p><button id="verify">'+t('我已创建，核对回执','Check receipt')+'</button><p id="verifyStatus" role="status"></p><small>'+t('选票编号 ','Ballot ID ')+ticket.hash.slice(0,12)+'</small></section>';
  const link=document.getElementById('confirm');link.href=ticket.link;
  const btn=document.getElementById('verify'),msg=document.getElementById('verifyStatus');
  btn.onclick=async()=>{
   btn.disabled=true;msg.textContent=t('正在核对…','Checking…');
   try{
    const result=await totals(true);
    const record=Object.entries(result.receipts).find(([,v])=>v.hash===ticket.hash);
    if(record){
     msg.textContent=t('已确认收票。两端合计每新增至少 5 份更新分布。','Ballot received. The next breakdown needs five new votes across both channels.')+' #'+record[0];
     btn.hidden=true;link.hidden=true;root.querySelector('h1').textContent=t('已收到你的选票','Your ballot was received');
    }else msg.textContent=t('暂未查到这份回执。请确认已点 Create，稍后再查。同一账号每项只计第一份有效票。','Receipt pending. Check that you clicked Create and try again later. Only the first valid ballot per account and poll counts.');
   }catch{msg.textContent=t('暂时无法读取回执，请稍后再查。','Cannot load receipts yet. Try again later.')}
   finally{btn.disabled=false}
  };
 }
 return {intro,policy,open,receipt,totals,git,prepare};
})();
