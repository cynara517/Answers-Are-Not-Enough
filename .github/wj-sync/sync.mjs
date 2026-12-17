import {chromium} from 'playwright-core';
import {extract,forms} from './aggregate.mjs';
import {appendFileSync,writeFileSync} from 'node:fs';
const cfg=JSON.parse(process.env.WJ_CONFIG);
delete process.env.WJ_CONFIG;
const next={};
const now=new Date().toISOString();
const browser=await chromium.launch({channel:'chrome',headless:true});
async function read(kind){
 const [url,pass]=cfg[kind];
 if(!/^https:\/\/wj\.qq\.com\/share\/survey\/[a-zA-Z0-9_-]+\/analytics$/.test(url)||!pass)throw Error('Invalid chart configuration');
 for(let attempt=0;attempt<3;attempt++){
  if(attempt)await new Promise(r=>setTimeout(r,attempt*4500));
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
    try{
     // Read fixed labels and counters only, excluding links to optional written responses.
     const id=await page.getByText('ID: '+forms[kind].id,{exact:true}).first().innerText();
     const columns=await page.locator('.stat-question').evaluateAll(questions=>questions.flatMap(q=>[
      q.querySelector('h4').innerText,
      q.querySelector('.stat-title').innerText.match(/填写\s+\d+/)?.[0],
      ...Array.from(q.querySelectorAll('.percentBar-bg,.percentBar-get-cont')).flatMap(row=>[
       row.querySelector('.percentBar-name-text').innerText,
       row.querySelector('.percentBar-count').innerText,
       row.querySelector('.percentBar-rate').innerText
      ])
     ]));
     return extract(kind,[id,...columns].join('\n'));
    }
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
 await Promise.all(Object.keys(forms).map(async kind=>{
  try{
   next[kind]={...await read(kind),checked:now};
   console.log(kind+' aggregate verified');
  }catch{
   console.log('::error::'+kind+' refresh failed. Keeping last validated data.');
   failed=true;
  }
 }));
}finally{await browser.close()}
writeFileSync(process.env.CHART_INPUT,JSON.stringify(next),{mode:0o600});
appendFileSync(process.env.GITHUB_STEP_SUMMARY,'### Tencent Survey · '+process.env.GITHUB_EVENT_NAME+'\n\n'+now+' · '+(failed?'Check protected chart access. Last valid data retained.':'Both protected aggregate charts verified.')+'\n');
if(failed)process.exitCode=1;
