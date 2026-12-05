const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ts=require('typescript'),{webpack}=require('next/dist/compiled/webpack/webpack');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output/attendance-punch');
async function main(){
 fs.mkdirSync(out,{recursive:true});
 const source=fs.readFileSync(path.join(root,'src/app/HRMS/Employee/Dashboard/CheckInButton.tsx'),'utf8')
  .replace('import { useRouter } from "next/navigation";','const useRouter=()=>({refresh:()=>{window.refreshed=true}});');
 fs.writeFileSync(path.join(out,'component.js'),ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2017,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText);
 fs.writeFileSync(path.join(out,'entry.cjs'),`
  const React=require('react'),{createRoot}=require('react-dom/client'),{CheckInButton}=require('./component');
  const complete=location.search.includes('complete');
  window.saved={workDate:'2026-10-08',checkInTime:complete?'1:30 AM IST':null,checkOutTime:complete?'8:30 AM IST':null};
  window.fail=false;window.posts=[];
  window.fetch=async(url,options={})=>{
   await new Promise(r=>setTimeout(r,100));
   if(!options.method)return new Response(JSON.stringify(window.saved));
   window.posts.push(JSON.parse(options.body));
   if(window.fail)return new Response(JSON.stringify({detail:'Synthetic save failure'}),{status:500});
   const checkout=!!JSON.parse(options.body).checkOut;
   window.saved.checkInTime='1:30 AM IST';window.saved.checkOutTime=checkout?'8:30 AM IST':null;
   return new Response(JSON.stringify({checkIn:'2026-10-07T20:00:00Z',checkOut:checkout?'2026-10-08T03:00:00Z':null}));
  };
  createRoot(document.getElementById('root')).render(React.createElement(CheckInButton,{initialTime:window.saved.checkInTime,initialCheckOutTime:window.saved.checkOutTime}));
 `);
 await new Promise((resolve,reject)=>webpack({mode:'development',devtool:false,entry:path.join(out,'entry.cjs'),output:{path:out,filename:'bundle.js'}},(e,s)=>e||s.hasErrors()?reject(e||s.toString()):resolve()));
 const cssDir=path.join(root,'.next/static/css'),css=fs.readdirSync(cssDir).filter(x=>x.endsWith('.css')).map(x=>fs.readFileSync(path.join(cssDir,x),'utf8')).join('\n');
 fs.writeFileSync(path.join(out,'index.html'),'<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css+'</style><div id="root" style="padding:24px;max-width:600px"></div><script src="bundle.js"></script>');
 const tab=await(await fetch('http://127.0.0.1:9230/json/new?about:blank',{method:'PUT'})).json(),ws=new WebSocket(tab.webSocketDebuggerUrl);
 await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 let id=0;const pending=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data),p=pending.get(m.id);if(p){pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result)}};
 const send=(method,params={})=>new Promise((resolve,reject)=>{const key=++id;pending.set(key,{resolve,reject});ws.send(JSON.stringify({id:key,method,params}))});
 const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value};
 const wait=async expression=>{for(let i=0;i<100;i++){if(await evaluate(expression))return;await new Promise(r=>setTimeout(r,100));}throw Error(expression)};
 try{
  for(const width of [1440,390]){
   await send('Emulation.setDeviceMetricsOverride',{width,height:700,deviceScaleFactor:1,mobile:width<500});
   const url='file:///'+path.join(out,'index.html').replaceAll('\\','/');
   await send('Page.navigate',{url});
   await wait("document.querySelector('button')?.textContent==='Check In'");
   await evaluate("window.fail=true;document.querySelector('button').click()");
   await wait("document.querySelector('[role=alert]')?.textContent==='Synthetic save failure'");
   assert.equal(await evaluate("document.querySelector('button').textContent"),'Check In');
   await evaluate("window.fail=false;document.querySelector('button').click()");
   await wait("document.querySelector('button').textContent==='Check Out'");
   assert.equal(await evaluate("document.body.textContent.toLowerCase().includes('1:30 am ist')"),true);
   await evaluate("document.querySelector('button').click()");
   await wait("document.querySelector('button').textContent==='Completed for today'");
   assert.equal(await evaluate("document.querySelector('button').disabled && document.body.textContent.toLowerCase().includes('8:30 am ist')"),true);
   assert.equal(await evaluate("window.posts.every(p=>p.workDate==='2026-10-08')&&window.posts[2].checkOut==='now'"),true);
   assert.equal(await evaluate("document.documentElement.scrollWidth>innerWidth"),false);
   await send('Page.navigate',{url:url+'?complete'});
   await wait("document.querySelector('button')?.textContent==='Completed for today'");
   assert.equal(await evaluate("document.body.textContent.includes('8:30 AM IST')"),true);
   console.log('Attendance check-in/out and restored state passed at '+width+'px');
  }
 }finally{await send('Browser.close');ws.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1});
