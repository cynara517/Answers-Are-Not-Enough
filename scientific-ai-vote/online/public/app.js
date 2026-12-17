'use strict';
const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search),board=query.has('board');

let lang=query.get('lang');
try{lang=lang||localStorage.getItem('ch-language')}catch{}
if(!['zh','en'].includes(lang))lang=navigator.language.startsWith('en')?'en':'zh';
const t=(zh,en)=>lang==='en'?en:zh;
const fields=[['chem','化学','Chemistry'],['materials','材料','Materials science'],['life','生命科学','Life sciences'],['medicine','医学','Medicine'],['physics','物理','Physics'],['math','数学','Mathematics'],['cs','计算机与人工智能','Computer science & AI'],['eng','控制与工程','Control & engineering'],['other','其他交叉学科','Other interdisciplinary fields']];
const dimensions=[['plan','科研规划','Research planning','谁最会设计研究方案？','Which designs the best research plan?'],['execute','科研执行','Research execution','谁最能用好工具完成任务？','Which uses tools most effectively?'],['evidence','证据可靠性','Evidence reliability','谁最会核对证据、发现错误？','Which checks evidence and spots errors best?']];
const escapeText=value=>String(value).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let ticket;
let custom=[],draft='',searchTerm='',models=[],field=board?'all':'',known=[],picks=['','',''],agree=false,busy=false;
const option=(value,label,selected)=>'<option value="'+escapeText(value)+'" '+(value===selected?'selected':'')+'>'+escapeText(label)+'</option>';
const select=(id,title,parts,selected)=>'<select id="'+id+'" aria-label="'+title+'">'+parts.map(([v,z,e])=>option(v,t(z,e),selected)).join('')+'</select>';
function draw(){
 document.documentElement.lang=t('zh-CN','en');
 $('poll').textContent=t('科研模型投票','Model vote');
 $('review').textContent=t('评分细则盲评','Blind review');
 $('review').href='https://cynara517.github.io/Answers-Are-Not-Enough/review.html?lang='+lang;
 $('live').textContent=t('投票结果','Results');
 $(board?'live':'poll').className='active';
 document.title='ChemHorizon · '+$(board?'live':'poll').textContent;
 $('poll').href='?lang='+lang;
 $('live').href='?board&lang='+lang;
 document.querySelectorAll('[data-lang]').forEach(b=>{
  b.setAttribute('aria-pressed',b.dataset.lang===lang);
  b.onclick=()=>{lang=b.dataset.lang;try{localStorage.setItem('ch-language',lang)}catch{}
    query.set('lang',lang);history.replaceState(null,'','?'+query);draw()};
 });
 if(board)onlineBoard('models',t,lang);else poll();
}
function poll(){
 if(ticket){ballotBox.receipt(ticket,t);$('view').insertAdjacentHTML('beforeend','<a href="?board&lang='+lang+'">'+t('查看模型榜单','See model rankings')+'</a>');return}
 const boxes=list=>'<div class="choices">'+list.map(m=>'<label class="choice"><input type="checkbox" name="model" value="'+escapeText(m)+'" '+(known.includes(m)?'checked':'')+'><span>'+escapeText(m)+'</span></label>').join('')+'</div>';
 $('view').innerHTML='<div class="tag">CHEMHORIZON　/　COMMUNITY POLL</div><h1>'+t('做科研，你最信任哪个模型？','Which AI model do you trust most for research?')+'</h1><p class="subtitle">'+t('请根据自己领域的科研经验投票。每项只选一个模型，拿不准的可以跳过。','Vote from your own experience. Pick one model per question and skip any you are unsure about.')+'</p>'+ballotBox.intro(t)+
 '<section class="card"><h2>'+t('你的研究方向','Your field')+'</h2>'+select('field',t('方向','Field'),[['','选择一个方向','Choose a field'],...fields],field)+'</section>'+
 '<section class="card"><h2>'+t('你用过或熟悉哪些模型？','Which models have you used or are familiar with?')+'</h2><input type="search" class="model-search" id="model-search" aria-label="'+t('搜索模型','Search models')+'" placeholder="'+t('搜索模型，如 GPT-6.3 或 Gemini Neon','Search models, e.g. GPT-6.3 or Gemini Neon')+'"><p id="no-match" hidden>'+t('没找到？可在下方添加自定义模型。','No match. Add your model below.')+'</p><p class="hint">'+t('论文评测的八个模型 · 可多选','Eight models in the study · Choose all that apply')+'</p>'+boxes(models.slice(0,8))+'<p class="hint">'+t('其他版本与系列 · 可多选','Other versions and families · Choose all that apply')+'</p>'+boxes(models.slice(8))+
 '<div class="writein"><label for="custom">'+t('自定义模型','Add a model')+'</label><p class="hint">'+t('填入模型名称和版本，添加后自动勾选。自填名称仅在本页使用，计票时合并为“其他自填模型”。','Enter a model and version. It will be selected automatically. Write-in names stay on this page and are counted as Other.')+'</p>'+
 '<form id="add-model"><input class="model-search" id="custom" maxlength="48" autocomplete="off" placeholder="'+t('模型名称和版本','Model name and version')+'"><button type="submit">'+t('添加','Add')+'</button></form><p role="status" class="hint" id="name-status"></p>'+boxes(custom)+'</div></section>'+
 '<section class="card"><h2>'+t('从勾选的模型中选出各项第一名','Your top choice for each question')+'</h2><div class="cols" id="choices"></div></section>'+
 '<section class="card"><label id="consent"><input type="checkbox" id="agree" '+(agree?'checked':'')+'> '+t('我同意公开 GitHub 参与记录并将加密选票纳入汇总。','I agree to public GitHub participation and aggregate counting of my encrypted vote.')+'</label><p class="hint">'+ballotBox.policy(t)+'</p></section><div id="err" role="alert"></div><button id="send" class="go">'+t('加密并前往 GitHub 确认 ↗','Encrypt and continue to GitHub ↗')+'</button>';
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

async function send(){
 if(busy||ticket)return;
 if(draft.trim()){
  $('name-status').textContent=t('请先点“添加”，或清空输入框。','Add the pending model or clear the input first.');$('custom').focus();return;
 }
 if(!field||!picks.some(Boolean)||!agree){
  $('err').textContent=t('请选择研究方向、至少投一项并勾选自愿参与。','Choose your field, vote on at least one question and confirm consent.');return;
 }
 busy=true;document.querySelectorAll('main input,main select,button').forEach(el=>el.disabled=true);
 try{
  $('err').textContent='';
  $('send').textContent=t('正在加密…','Encrypting…');
  ticket=await ballotBox.open(field,known,picks,models);
  draw();scrollTo(0,0);
 }catch{busy=false;draw();$('err').textContent=t('加密未完成，选票没有发送。请用最新版浏览器打开 GitHub Pages 再试。','Encryption failed. Nothing was sent. Retry on GitHub Pages with a current browser.')}
 finally{document.querySelectorAll('[data-lang]').forEach(el=>el.disabled=false)}
}
fetch('./models.json?v=20261215b',{cache:'no-cache'}).then(r=>r.json()).then(data=>{
 models=data;draw();

}).catch(()=>{$('view').textContent=t('页面加载失败，请刷新。','Loading failed. Please reload.')});
