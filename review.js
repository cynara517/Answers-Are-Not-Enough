'use strict';
const $=k=>document.getElementById(k), view=$('view');
let ticket;
const params=new URLSearchParams(location.search),board=params.has('board');
let lang=params.get('lang')==='en'?'en':'zh',done=false,agreed=false,waiting=false,revealed=false;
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
 $('home').href='./?lang='+lang;
 $('back').textContent=t('评分细则盲评','Blind review');
 $('back').href='?lang='+lang;
 $('results').textContent=t('盲评统计','Review results');
 $('results').href='?board&lang='+lang;
 $(board?'results':'back').className='active';
 document.querySelectorAll('[data-lang]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.lang===lang);b.onclick=()=>{if(!waiting){lang=b.dataset.lang;draw()}}});
 if(board){onlineBoard('review',t,lang);return}
 const [question,context,criteria,weights,explanation,closing]=caseStudy[lang];
 if(ticket&&!revealed){
  ballotBox.receipt(ticket,t);
  view.insertAdjacentHTML('beforeend','<button id="explain">'+t('查看来源与解析','Reveal sources')+'</button>　<a href="?board&lang='+lang+'">'+t('查看统计','View results')+'</a>');
  $('explain').onclick=()=>{revealed=true;draw()};return
 }
 if(done){
  view.innerHTML='<div class="tag">'+(ticket?t('单题解析 · 请在 GitHub 确认投票','Explanation · Confirm on GitHub'):t('仅体验 · 未保存','Practice · Nothing saved'))+'</div><h1>'+t('两套标准的区别','Comparing the two rubrics')+'</h1>'+
  order.map((k,i)=>'<article><h2>'+('AB'[i])+' · '+sources()[k]+'</h2><p>'+esc(explanation[k])+'</p></article>').join('')+'<p class="note">'+esc(closing)+'</p><a href="?board&lang='+lang+'">'+t('查看单题汇总','View case results')+'</a>';return;
 }
 const group=i=>'<section class="card"><h2>'+title(i)+'</h2><div class="choices">'+[['A','A','A'],['B','B','B'],...extra(i)].map(([v,z,e])=>'<label class="choice"><input type="radio" name="q'+i+'" value="'+v+'" '+(answers[i]===v?'checked':'')+'><span>'+t(z,e)+'</span></label>').join('')+'</div></section>';
 view.innerHTML='<div class="tag">'+t('FRONTIERSCIENCE　/　光化学盲评','FRONTIERSCIENCE　/　BLIND REVIEW')+'</div><h1>'+esc(question)+'</h1>'+ballotBox.intro(t)+'<div class="card"><p style="white-space:pre-line">'+esc(context)+'</p>'+problemTable()+'</div>'+
 '<p>'+t('请比较以下两套评分细则摘要，无需提交计算过程。A、B 顺序随机，选择后再揭晓来源。','Compare the two summaries in random order. No written solution is required. Sources are revealed after you choose.')+'</p><div class="grid">'+order.map((k,i)=>'<article><h2>'+t('标准 ','Rubric ')+'AB'[i]+'</h2><ol>'+criteria[k].map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol><details><summary>'+t('查看权重','Scoring weights')+'</summary>'+esc(weights[k])+'</details></article>').join('')+'</div>'+group(0)+group(1)+
 '<section class="card"><label><input id="agree" type="checkbox" '+(agreed?'checked':'')+'> '+t('我同意公开 GitHub 参与记录并将加密选票纳入汇总。','I agree to public GitHub participation and aggregate counting of my encrypted vote.')+'</label><p class="hint">'+ballotBox.policy(t)+'</p></section>'+
 '<div id="err" role="alert"></div><button class="go" id="submit">'+t('加密并前往 GitHub 确认 ↗','Encrypt and continue to GitHub ↗')+'</button><button id="practice">'+t('只看解析，不计票','Reveal without voting')+'</button>';
 document.querySelectorAll('[type=radio]').forEach(b=>b.onchange=()=>answers[Number(b.name[1])]=b.value);
 $('agree').onchange=e=>agreed=e.target.checked;
 $('submit').onclick=send;
 $('practice').onclick=()=>{if(!waiting){agreed=false;done=true;draw();scrollTo(0,0)}};
}

async function send(){
 if(waiting||done)return;
 if(!answers.every(Boolean)||!agreed){$('err').textContent=t('请完成两次选择并勾选同意，或直接查看解析。','Choose twice and confirm consent, or reveal without voting.');return}
 const picks=answers.map(v=>v==='A'||v==='B'?submitted[order['AB'.indexOf(v)]]:v);
 waiting=true;document.querySelectorAll('main input,main button').forEach(b=>b.disabled=true);
 try{
  $('err').textContent='';
  $('submit').textContent=t('正在加密…','Encrypting…');
  ticket=await ballotBox.open('review',null,picks,null);
  done=true;draw();scrollTo(0,0);
 }catch{draw();$('err').textContent=t('加密未完成，未发送选票。请用最新版浏览器重试。','Encryption failed. Nothing was sent. Retry in a current browser.')}
 finally{waiting=false}
}
// Public bilingual summaries of the single FrontierScience photochemistry case.
const caseStudy={
 zh:[
  '银纳米立方体附近，亚甲蓝分解有多快？',
  '请比较两种波长下的亚甲蓝分解速率，并求 785 nm 与 532 nm 的速率比。忽略光致升温。两种波长的入射光子通量均为 2 × 10²⁰ 光子/(cm²·s)，增强因子均为 4 × 10⁴。',
  [
   ['先取增强因子的平方根，再用它的平方乘以入射光子通量。两种波长的有效光子通量均为 8 × 10²⁴ 光子/(cm²·s)。','将有效光子通量乘以激发截面，得到激发速率 2.4 × 10⁷ 和 8 × 10⁶ s⁻¹。','将激发速率乘以初始分解速率，给出 2.4 × 10⁶ 和 1.6 × 10⁵ 个分子/秒。','列出速率比的计算式，并给出 785 nm 与 532 nm 的速率比为 15。'],
   ['将入射光子通量、激发截面和增强因子相乘。也允许将初始分解速率作为独立项加回。','核对增强前的 600 和 200 s⁻¹，以及增强后的 2.4 × 10⁷ 和 8 × 10⁶ 个分子/秒。','核对各波长对应的截面和初始速率，不引入题目未给出的量子效率。','逐步检查量纲，最终报告每秒分解的分子数。速率比不单独计分。']
  ],
  ['原有 10 项，各占 10%。按上述四组汇总为 40%、20%、20%、20%。','四项分别占 29.41%、26.47%、23.53%、20.59%。'],
  ['激发速率乘以初始分解速率，单位是分子数/秒²，与题目要求的分子数/秒不符。','直接将激发事件数换算成分解分子数，仍需说明转化产率和体系归一化的依据。'],
  '发现一种计算的量纲错误，仍需独立核验另一种计算的假设。本次投票只反映这道题的偏好。'
 ],
 en:[
  'How fast does methylene blue decompose near a silver nanocube?',
  'Compare the decomposition rates and find the ratio at 785 nm relative to 532 nm. Neglect light-induced heating. At both wavelengths the incident flux is 2 × 10²⁰ photons/(cm²·s) and the enhancement factor is 4 × 10⁴.',
  [
   ['Take the square root of the enhancement factor. Multiply the incident flux by the square of this value to obtain 8 × 10²⁴ photons/(cm²·s) at both wavelengths.','Multiply effective flux by cross section to obtain excitation rates of 2.4 × 10⁷ and 8 × 10⁶ s⁻¹.','Multiply each excitation rate by its baseline decomposition rate to give 2.4 × 10⁶ and 1.6 × 10⁵ molecules/s.','Show the ratio calculation and report a 785 nm to 532 nm rate ratio of 15.'],
   ['Multiply incident flux, cross section and enhancement factor. The baseline decomposition rate may be added as an independent term.','Check 600 and 200 s⁻¹ before enhancement, then 2.4 × 10⁷ and 8 × 10⁶ molecules/s after enhancement.','Match each wavelength to its cross section and baseline rate. Do not introduce an unspecified quantum efficiency.','Check dimensions at each step. Report molecules decomposed per second. The ratio has no separate score.']
  ],
  ['Ten criteria at 10% each, grouped here as 40%, 20%, 20% and 20%.','Four criteria weighted at 29.41%, 26.47%, 23.53% and 20.59%.'],
  ['Multiplying the excitation rate by the baseline decomposition rate gives molecules/s², inconsistent with the requested molecules/s.','Equating excitation events with decomposed molecules still requires a justified conversion yield and normalization.'],
  'Finding a dimensional error in one calculation leaves the assumptions of the other to be tested. This vote reflects preferences on one case.'
 ]
};
function problemTable(){
 const units=t('个分子/秒','molecules/s');
 return '<table class="parameters"><thead><tr><th>'+t('波长','Wavelength')+'</th><th>'+t('激发截面','Excitation cross section')+'</th><th>'+t('初始分解速率','Baseline decomposition rate')+'</th></tr></thead><tbody><tr><td>785 nm</td><td>3 × 10⁻¹⁸ cm²</td><td>0.1 '+units+'</td></tr><tr><td>532 nm</td><td>1 × 10⁻¹⁸ cm²</td><td>0.02 '+units+'</td></tr></tbody></table>';
}
// Old invitation links now open the same fixed public case.
if(location.hash)history.replaceState(null,'',location.pathname+location.search);
draw();
