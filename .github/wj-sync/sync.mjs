import {chromium} from 'playwright-core';
import {extract,release,forms} from './aggregate.mjs';
import {appendFileSync} from 'node:fs';
const cfg=JSON.parse(process.env.WJ_CONFIG);
const token=process.env.GITHUB_TOKEN;
delete process.env.WJ_CONFIG;
delete process.env.GITHUB_TOKEN;
const endpoint='https://api.github.com/repos/cynara517/Answers-Are-Not-Enough/contents/wechat.json';
const headers={Authorization:'Bearer '+token,'User-Agent':'ChemHorizon','Content-Type':'application/json'};
const request=(path,opts={})=>fetch(endpoint+path,{headers,redirect:'error',signal:AbortSignal.timeout(20000),...opts});
const res=await request('?ref=online-results');
if(!res.ok&&res.status!==404)throw Error('Could not load previous snapshot');
const file=res.ok?await res.json():null;
const current=file?JSON.parse(Buffer.from(file.content,'base64')):{version:1,source:'tencent-survey'};
if(current.version!==1||current.source!=='tencent-survey')throw Error('Invalid previous snapshot');
const next=structuredClone(current);
const now=new Date().toISOString();
const browser=await chromium.launch({channel:'chrome',headless:true});
async function read(kind){
 const [url,pass]=cfg[kind];
 if(!/^https:\/\/wj\.qq\.com\/share\/survey\/[a-zA-Z0-9_-]+\/analytics$/.test(url)||!pass)throw Error('Invalid chart configuration');
 for(let attempt=0;attempt<2;attempt++){
  const ctx=await browser.newContext({locale:'zh-CN',viewport:{width:1440,height:950}});
  let stage='chart';
  try{
   const page=await ctx.newPage();
   const r=await page.goto(url,{waitUntil:'domcontentloaded',timeout:28000});
   if(!r?.ok()||page.url()!==url)throw Error();
   stage='access';
   await page.getByPlaceholder('请输入密码').fill(pass,{timeout:14000});
   await page.getByText('查看',{exact:true}).click({timeout:5000});
   stage='render';
   await page.getByText('ID: '+forms[kind].id,{exact:true}).first().waitFor({state:'attached',timeout:20000});
   await page.getByText(kind==='models'?'无法判断，跳过此项':'均不合适',{exact:true}).first().waitFor({state:'attached',timeout:16000});
   stage='validation';
   for(let step=0;step<6;step++){
    try{return extract(kind,await page.locator('body').innerText())}
    catch{await new Promise(r=>setTimeout(r,850))}
   }
   throw Error();
  }catch{console.log(kind+' unavailable at '+stage)}
  finally{await ctx.close()}
 }
 throw Error('No validated snapshot');
}
let failed=false;
try{
 for(const kind of Object.keys(forms)){
  try{
   next[kind]=release(kind,current[kind],await read(kind),now);
   console.log(kind+' aggregate verified');
  }catch{
   if(next[kind])next[kind].error=true;
   console.log('::error::'+kind+' refresh failed. Keeping last validated data.');
   failed=true;
  }
 }
}finally{await browser.close()}
if(JSON.stringify(next)!==JSON.stringify(current)){
 const result=await request('',{method:'PUT',body:JSON.stringify({
  branch:'online-results',message:'Refresh Tencent Survey aggregates',sha:file?.sha,
  content:Buffer.from(JSON.stringify(next,null,2)+'\n').toString('base64')
 })});
 if(!result.ok)throw Error('Snapshot update failed '+result.status);
}
appendFileSync(process.env.GITHUB_STEP_SUMMARY,'### Tencent Survey · '+process.env.GITHUB_EVENT_NAME+'\n\n'+now+' · '+(failed?'Check protected chart access. Last valid data retained.':'Both protected aggregate charts verified.')+'\n');
if(failed)process.exitCode=1;
