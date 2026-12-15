// Shared by the browser and the vote service. Preserve version punctuation and "+".
const modelNames=(()=>{
 const clean=v=>typeof v==='string'?v.normalize('NFKC').trim().replace(/\s+/gu,' '):'';
 const key=v=>{
  const k=clean(v).toLowerCase().replace(/[ _\-‐‑–—]/gu,'');
  return k==='geminineon'?'gemini4neon':k;
 };
 function resolve(value,catalog){
  const v=clean(value);
  if(!v||v.length>48||!/^[(\p{L}\p{N}][\p{L}\p{M}\p{N} _.:()+/‐‑–—-]*$/u.test(v)||
      !/\p{L}/u.test(v)||/https?:|www\.|\/\/|\d{9}|(?:\.[a-z]{2,})(?:[/: ]|$)/i.test(v))return '';
  return catalog.find(name=>key(name)===key(v))||v;
 }
 return {key,resolve,limit:8};
})();
