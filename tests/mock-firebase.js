const http=require('http');let root={};const subs=[];
const parts=p=>p.replace(/\.json$/,'').split('/').filter(Boolean);
const get=ks=>ks.reduce((o,k)=>o&&typeof o==='object'?o[k]:undefined,root);
const sv=v=>Array.isArray(v)?v.map(sv):v&&typeof v==='object'?(v['.sv']==='timestamp'?Date.now():Object.fromEntries(Object.entries(v).map(([k,x])=>[k,sv(x)]))):v;
function set(ks,v){if(!ks.length){root=v||{};return}let o=root;for(const k of ks.slice(0,-1)){if(!o[k]||typeof o[k]!=='object')o[k]={};o=o[k]}const l=ks[ks.length-1];if(v===null)delete o[l];else o[l]=v}
function notify(){for(const s of subs){const d=get(s.ks);const j=JSON.stringify(d??null);if(j!==s.last){s.last=j;s.res.write(`event: put\ndata: ${JSON.stringify({path:'/',data:d??null})}\n\n`)}}}
http.createServer((q,r)=>{r.setHeader('Access-Control-Allow-Origin','*');r.setHeader('Access-Control-Allow-Methods','*');r.setHeader('Access-Control-Allow-Headers','*');
 if(q.method==='OPTIONS'){r.end();return}const ks=parts(new URL(q.url,'http://x').pathname);
 // same rules as FIREBASE-REGLER.md: only rooms/<secret of at least 32 characters>/...
 if(ks[0]!=='rooms'||!ks[1]||ks[1].length<32){r.writeHead(401,{'Content-Type':'application/json'});r.end('{"error":"Permission denied"}');return}
 if(q.method==='GET'&&/event-stream/.test(q.headers.accept||'')){r.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache'});const s={ks,res:r,last:null};subs.push(s);notify();q.on('close',()=>subs.splice(subs.indexOf(s),1));return}
 let b='';q.on('data',c=>b+=c);q.on('end',()=>{let v=b?JSON.parse(b):null;if(q.method==='PUT')v=sv(v);
  if(q.method==='PUT')set(ks,v);else if(q.method==='PATCH'){const cur=get(ks)||{};set(ks,Object.assign({},cur,sv(v)))}else if(q.method==='DELETE')set(ks,null);
  r.setHeader('Content-Type','application/json');r.end(JSON.stringify(q.method==='GET'?get(ks)??null:v));if(q.method!=='GET')notify()})}).listen(9000);
