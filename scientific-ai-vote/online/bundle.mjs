import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');
const files={};
for(const [p,t] of Object.entries({'index.html':'text/html','review.html':'text/html','review.js':'text/javascript','style.css':'text/css','names.js':'text/javascript','submit.js':'text/javascript','app.js':'text/javascript','models.json':'application/json','vote.svg':'image/svg+xml'}))files['/'+p]=[t,read('public/'+p)];
files['/']=files['/index.html'];
mkdirSync('worker',{recursive:true});
writeFileSync('worker/index.js','const files='+JSON.stringify(files)+';\nconst models='+JSON.stringify(JSON.parse(read('public/models.json')))+';\n'+read('public/names.js')+'\n'+read('service.mjs'));
