// Disposable synthetic survey only. Do not use individual submissions or a logged-in profile.
import {chromium} from 'playwright-core';
import {appendFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const source=process.env.WJ_URL;
if(!/^https:\/\/wj\.qq\.com\/share\/survey\/[a-zA-Z0-9_-]+\/analytics$/.test(source||''))throw Error('Missing or invalid test share');
delete process.env.WJ_URL;
function extract(text){
 const section=text.split('请选择一项用于验证统计更新').at(1);
 if(!section)throw Error('Question unavailable');
 const n=Number(section.match(/填写\s+(\d+)/)?.[1]);
 const items=new Map();
 for(const m of section.matchAll(/(蓝色样本|绿色样本)\s+(\d+)\s+([\d.]+)%/gu)){
  if(items.has(m[1]))assert.equal(items.get(m[1]),Number(m[2]));
  items.set(m[1],Number(m[2]));
 }
 const blue=items.get('蓝色样本'),green=items.get('绿色样本');
 assert.equal(blue+green,n);
 assert.deepEqual([n,blue,green],[2,1,1]);
 return {total:n,blue,green};
}
const browser=await chromium.launch({channel:'chrome',headless:true});
let result;
try{
 for(let attempt=1;attempt<=2;attempt++){
  const context=await browser.newContext({locale:'zh-CN',viewport:{width:1320,height:875}});
  const page=await context.newPage();
  let stage='navigation';
  try{
   const response=await page.goto(source,{waitUntil:'domcontentloaded',timeout:34000});
   if(!response?.ok())throw Error('Response');
   stage='anonymous rendering';
   await page.getByText('绿色样本',{exact:true}).first().waitFor({state:'attached',timeout:25000});
   stage='count verification';
   result=extract(await page.locator('body').innerText());
   break;
  }catch{console.log('Attempt '+attempt+' failed during '+stage)}
  finally{await context.close()}
 }
}finally{await browser.close()}
if(!result)throw Error('Synthetic share not verified. No result written.');
const when=new Date().toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false});
const report='### 腾讯问卷 · 独立测试通过\n\n北京时间 '+when+'　·　'+process.env.GITHUB_EVENT_NAME+'\n\n|虚拟票合计|蓝色样本|绿色样本|\n|---:|---:|---:|\n|'+result.total+'|'+result.blue+'|'+result.green+'|\n\n未登录读取。结果仅用于本次核对，不计入正式投票。\n';
appendFileSync(process.env.GITHUB_STEP_SUMMARY,report);
console.log('Test only',result);
