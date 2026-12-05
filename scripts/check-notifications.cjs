// Exercise the real notification hook and panel with synthetic responses only.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ts=require('typescript'),{webpack}=require('next/dist/compiled/webpack/webpack');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output/notifications');
async function main(){
 fs.mkdirSync(out,{recursive:true});
 const folder=path.join(root,'src/app/HRMS/components/header');
 for(const name of ['useNotifications','NotificationsPanel']){
  let source=fs.readFileSync(path.join(folder,name+(name==='useNotifications'?'.ts':'.tsx')),'utf8');
  source=source.replace('import { useRouter } from "next/navigation";','const useRouter=()=>({push:href=>{window.destination=href}});')
   .replace('import { HeaderOverlay } from "./HeaderOverlay";','const HeaderOverlay=({children})=><div>{children}</div>;')
   .replace('import { useHeaderPanel } from "./useHeaderPanel";','const useHeaderPanel=selector=>selector({close:()=>{window.panelClosed=true}});');
  fs.writeFileSync(path.join(out,name+'.js'),ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2017,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText);
 }
 fs.writeFileSync(path.join(out,'entry.cjs'),`
  const React=require('react'),{createRoot}=require('react-dom/client');
  const {useNotifications}=require('./useNotifications'),{NotificationsPanel}=require('./NotificationsPanel');
  window.items=[];window.fail=false;window.requests=[];
  window.fetch=async(url,options={})=>{
   window.requests.push({url,method:options.method});
   await new Promise(r=>setTimeout(r,100));
   if(window.fail)return new Response('{}',{status:500});
   if(options.method==='POST'){window.items=window.items.map(x=>({...x,read:true}));return new Response('{}');}
   return new Response(JSON.stringify({items:window.items,unread_count:window.items.filter(x=>!x.read).length}));
  };
  function App(){const state=useNotifications(true,true);return React.createElement('main',null,
   React.createElement('span',{id:'badge'},String(state.unread)),React.createElement(NotificationsPanel,state));}
  createRoot(document.getElementById('root')).render(React.createElement(App));
 `);
 await new Promise((resolve,reject)=>webpack({mode:'development',devtool:false,entry:path.join(out,'entry.cjs'),output:{path:out,filename:'bundle.js'}},
  (error,stats)=>error||stats.hasErrors()?reject(error||stats.toString()):resolve()));
 const cssDir=path.join(root,'.next/static/css'),css=fs.readdirSync(cssDir).filter(x=>x.endsWith('.css')).map(x=>fs.readFileSync(path.join(cssDir,x),'utf8')).join('\n');
 fs.writeFileSync(path.join(out,'index.html'),'<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css+'</style><div id="root"></div><script src="bundle.js"></script>');
 const tab=await(await fetch('http://127.0.0.1:9230/json/new?about:blank',{method:'PUT'})).json();
 const ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject});
 let id=0;const pending=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data),p=pending.get(m.id);if(p){pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result)}};
 const send=(method,params={})=>new Promise((resolve,reject)=>{const key=++id;pending.set(key,{resolve,reject});ws.send(JSON.stringify({id:key,method,params}))});
 const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value};
 const wait=async expression=>{for(let i=0;i<80;i++){if(await evaluate(expression))return;await new Promise(r=>setTimeout(r,100));}throw Error(expression)};
 try{
  for(const width of [1440,390]){
   await send('Emulation.setDeviceMetricsOverride',{width,height:850,deviceScaleFactor:1,mobile:width<500});
   await send('Page.navigate',{url:'file:///'+path.join(out,'index.html').replaceAll('\\','/')});
   await wait("document.body.textContent.includes('caught up')");
   await evaluate("window.items=[{id:'test-one',message:'Your leave request was approved.',created_at:'2026-10-07T09:00:00Z',read:false,href:'/HRMS/Employee/leaves-management'}];window.dispatchEvent(new Event('focus'))");
   await wait("document.querySelector('#badge').textContent==='1'");
   assert.equal(await evaluate("document.body.textContent.includes('Your leave request was approved.')"),true);
   assert.equal(await evaluate("document.documentElement.scrollWidth>innerWidth"),false);
   const shot=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,'panel-'+width+'.png'),Buffer.from(shot.data,'base64'));
   await evaluate("window.fail=true;document.querySelector('li button').click()");
   await wait("document.body.textContent.includes('Couldn’t mark')");
   assert.equal(await evaluate("!!window.destination"),false);
   await wait("!document.querySelector('li button').disabled");
   await evaluate("window.fail=false;document.querySelector('li button').click()");
   await wait("window.destination==='/HRMS/Employee/leaves-management' && document.querySelector('#badge').textContent==='0'");
   assert.equal(await evaluate("window.requests.some(x=>x.url==='/api/v1/notifications/test-one/read'&&x.method==='POST')"),true);
   await evaluate("window.fail=true;window.dispatchEvent(new Event('focus'))");
   await wait("document.body.textContent.includes('Couldn’t load')");
   await evaluate("window.fail=false;[...document.querySelectorAll('button')].find(b=>b.textContent==='Retry').click()");
   await wait("!document.querySelector('[role=alert]')");
   for(const href of ['/HRMS/Admin/AttendanceLeave/leave-manager','/HRMS/Admin/EmployeeSelfService/reimbursements-claims','/HRMS/Admin/EmployeeManagement/document-repository']){
    await evaluate("window.destination=null;window.items=[{id:'admin-review',message:'New employee request awaiting review.',created_at:'2026-10-07T09:00:00Z',read:false,href:"+JSON.stringify(href)+"}];window.dispatchEvent(new Event('focus'))");
    await wait("document.querySelector('#badge').textContent==='1'");
    await evaluate("document.querySelector('li button').click()");
    await wait("window.destination==="+JSON.stringify(href)+" && document.querySelector('#badge').textContent==='0'");
   }
   console.log('Notification states passed at '+width+'px');
  }
 }catch(error){console.error(await evaluate("({text:document.body.textContent,destination:window.destination,requests:window.requests})"));throw error;}
 finally{await send('Browser.close');ws.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1});
