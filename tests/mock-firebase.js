// En låtsas-Firebase för testerna. Den följer samma regler som FIREBASE-REGLER.md, skickar live-ändringar som Firebase gör
// (bara den del som ändrats) och räknar datamängden: GET /__stats ger byte per kategori, /__reset nollar.
// Simulerade mobiler i testerna lägger till ?bot=1 så att deras trafik räknas för sig.
const http=require('http');let root={};const subs=[];
const parts=p=>p.replace(/\.json$/,'').split('/').filter(Boolean);
const get=ks=>ks.reduce((o,k)=>o&&typeof o==='object'?o[k]:undefined,root);
const sv=v=>Array.isArray(v)?v.map(sv):v&&typeof v==='object'?(v['.sv']==='timestamp'?Date.now():Object.fromEntries(Object.entries(v).map(([k,x])=>[k,sv(x)]))):v;
function set(ks,v){if(!ks.length){root=v||{};return}let o=root;for(const k of ks.slice(0,-1)){if(!o[k]||typeof o[k]!=='object')o[k]={};o=o[k]}const l=ks[ks.length-1];if(v===null)delete o[l];else o[l]=v}
let st={};const add=(k,n)=>{st[k]=st[k]||{n:0,b:0};st[k].n++;st[k].b+=n};
// a category: who (tv, phone, bot) and what (the first part of the path after the room)
const cat=(q,ks)=>{const who=/bot=1/.test(q.url)?'bot':/Mobile/.test(q.headers['user-agent']||'')?'phone':'tv';return who+' '+(ks[2]||'rum')};
const pre=(a,b)=>a.length<=b.length&&a.every((k,i)=>k===b[i]);
function notify(ks){for(const s of subs){let path,data;if(pre(s.ks,ks)){path='/'+ks.slice(s.ks.length).join('/');data=get(ks)??null}else if(pre(ks,s.ks)){path='/';data=get(s.ks)??null}else continue;
  const ev=`event: put\ndata: ${JSON.stringify({path,data})}\n\n`;s.res.write(ev);add(s.cat+' (live)',Buffer.byteLength(ev))}}
http.createServer((q,r)=>{r.setHeader('Access-Control-Allow-Origin','*');r.setHeader('Access-Control-Allow-Methods','*');r.setHeader('Access-Control-Allow-Headers','*');
 if(q.method==='OPTIONS'){r.end();return}const u=new URL(q.url,'http://x');
 if(u.pathname==='/__stats'){r.setHeader('Content-Type','application/json');r.end(JSON.stringify(st));return}
 if(u.pathname==='/__reset'){st={};r.end('{}');return}
 const ks=parts(u.pathname);
 // same rules as FIREBASE-REGLER.md: only rooms/<secret of at least 32 characters>/...
 if(ks[0]!=='rooms'||!ks[1]||ks[1].length<32){r.writeHead(401,{'Content-Type':'application/json'});r.end('{"error":"Permission denied"}');return}
 const c=cat(q,ks);
 // FIREBASE-REGLER.md: a name in players may be at most 20 characters
 const nameOk=v=>!v||typeof v.name==='string'&&v.name.length<=20;
 if(q.method==='GET'&&/event-stream/.test(q.headers.accept||'')){r.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache'});const s={ks,res:r,cat:c};subs.push(s);
  const ev=`event: put\ndata: ${JSON.stringify({path:'/',data:get(ks)??null})}\n\n`;r.write(ev);add(c+' (live)',Buffer.byteLength(ev));q.on('close',()=>subs.splice(subs.indexOf(s),1));return}
 let b='';q.on('data',x=>b+=x);q.on('end',()=>{let v=b?JSON.parse(b):null;if(q.method==='PUT')v=sv(v);if(ks[2]==='players'&&ks.length===4&&q.method==='PUT'&&!nameOk(v)){r.writeHead(400);r.end('{"error":"Permission denied"}');return}const before=JSON.stringify(get(ks)??null);
  if(q.method==='PUT')set(ks,v);else if(q.method==='PATCH'){const cur=get(ks)||{};set(ks,Object.assign({},cur,sv(v)))}else if(q.method==='DELETE')set(ks,null);
  const out=JSON.stringify(q.method==='GET'?get(ks)??null:v);add(c+' '+q.method,Buffer.byteLength(b)+Buffer.byteLength(out));
  r.setHeader('Content-Type','application/json');r.end(out);if(q.method!=='GET'&&JSON.stringify(get(ks)??null)!==before)notify(ks)})}).listen(9000);
