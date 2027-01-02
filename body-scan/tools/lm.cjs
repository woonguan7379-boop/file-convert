const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),http=require('http');
const V='/home/user/file-convert/body-scan/vendor/';
const sv=http.createServer((q,r)=>{const f=q.url=='/core.js'?'/home/user/file-convert/body-scan/core.js':q.url.startsWith('/v/')?V+q.url.slice(3):q.url=='/'?'work/lm.html':'bodym'+q.url;fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':f.endsWith('.html')?'text/html':f.endsWith('js')?'text/javascript':f.endsWith('wasm')?'application/wasm':'image/png'});r.end(d)})}).listen(8200);
const jobs=JSON.parse(fs.readFileSync(process.argv[2])),out={};
(async()=>{const b=await chromium.launch();let k=0;const t=Date.now();await Promise.all([0,1,2,3].map(async()=>{const p=await(await b.newContext()).newPage();await p.goto('http://localhost:8200/');await p.waitForFunction(()=>window.ok,null,{timeout:60000});while(k<jobs.length){const j=jobs[k++];out[j]=await p.evaluate(u=>feat('/'+u),j)}}));
fs.writeFileSync(process.argv[3],JSON.stringify(out));const v=Object.values(out);console.log(v.length,'detected',v.filter(Boolean).length,(Date.now()-t)+'ms');await b.close();sv.close()})();
