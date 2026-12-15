'use strict';
// Shared by the model poll and the blind review.
const submissions=(()=>{
 function receipt(storageKey){
  let value;
  try{value=localStorage.getItem(storageKey)}catch{}
  if(typeof value==='string'&&/^[a-f0-9]{32}$/.test(value))return value;
  if(!globalThis.crypto?.getRandomValues)throw Error('browser');
  value=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
  try{localStorage.setItem(storageKey,value)}catch{}
  return value;
 }
 async function request(url,init,ms){
  const controller=typeof AbortController==='function'?new AbortController():null;
  let timer;
  const expiry=new Promise((_,reject)=>{
   timer=setTimeout(()=>{reject(Error('timeout'));controller?.abort()},ms);
  });
  const read=async()=>{
   let response;
   try{response=await fetch(url,{...init,signal:controller?.signal})}catch{throw Error('network')}
   if(!response.ok)throw Error('HTTP '+response.status);
   try{return await response.json()}catch{throw Error('response')}
  };
  try{return await Promise.race([read(),expiry])}finally{clearTimeout(timer)}
 }
 async function send(url,payload,onRetry){
  const body=JSON.stringify(payload);
  const options={method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body,credentials:'omit',referrerPolicy:'strict-origin'};
  for(let attempt=0;attempt<2;attempt++){
   try{
    const data=await request(url,options,attempt?45000:30000);
    if(data?.ok!==true)throw Error('response');
    return data;
   }catch(e){
    if(attempt||!['network','timeout','HTTP 502','HTTP 503','HTTP 504'].includes(e.message)||navigator.onLine===false)throw e;
    onRetry();
    await new Promise(resolve=>setTimeout(resolve,1200));
   }
  }
 }
 function message(e,t){
  const reason=e.message;
  if(reason==='browser')return t('当前浏览器不支持生成投票凭据，请用系统浏览器打开。','Open this link in your system browser to create a voting receipt.');
  if(reason==='HTTP 400')return t('计票服务未接受这份选票（400）。请核对模型名和选项后重新提交。','The vote was rejected (400). Check the model names and selections before submitting again.');
  if(reason==='HTTP 403')return t('该页面来源未获允许（403）。请从项目主页重新进入。','This page origin was rejected (403). Open the poll from the project homepage.');
  if(reason==='HTTP 429')return t('请求过于频繁（429）。请稍后重试。','Too many requests (429). Try again later.');
  if(reason==='timeout')return t('等待计票回执超时，选项已保留。请在本页重试，避免重复计票。','Timed out waiting for confirmation. Retry on this page with the same receipt.');
  if(reason==='network')return navigator.onLine===false?t('当前离线，联网后请在本页重试。','You are offline. Reconnect and retry on this page.'):t('未收到在线计票回执。已保留选项。若在会场，请改扫主持电脑上的二维码，现场票单独汇总。','No online receipt. Your choices are still here. At the poster, scan the host laptop’s QR code for the separate on-site poll.');
  if(reason==='response')return t('未收到有效的计票回执。请在本页重试。','The service did not return a valid receipt. Retry on this page.');
  if(/^HTTP \d{3}$/.test(reason))return t('计票服务暂时不可用（'+reason+'），请在本页重试。','Voting service unavailable ('+reason+'). Retry on this page.');
  return t('浏览器未能完成提交，选项已保留。请在本页重试。','The browser could not complete submission. Your choices are still here.');
 }
 return {receipt,send,message,request};
})();
