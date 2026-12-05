const fs=require('node:fs'),path=require('node:path');
async function main(){
 const tab=await(await fetch('http://127.0.0.1:9229/json/new?about:blank',{method:'PUT'})).json();
 const ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject});
 let id=0;const tasks=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data),t=tasks.get(m.id);if(t){tasks.delete(m.id);m.error?t.reject(m.error):t.resolve(m.result)}};
 const send=(method,params={})=>new Promise((resolve,reject)=>{const key=++id;tasks.set(key,{resolve,reject});ws.send(JSON.stringify({id:key,method,params}))});
 await send('Page.enable');
 const results=process.argv[2]?JSON.parse(fs.readFileSync('test-output/page-audit/layout-results.json')).filter(p=>p.route!==process.argv[2]):[];
 const pages=JSON.parse(fs.readFileSync('test-output/page-audit/coverage.json')).filter(p=>p.fixture&&(!process.argv[2]||p.route===process.argv[2]));
 for(const page of pages)for(const width of [1440,1024,768,390]){
  await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:width<500});
  await send('Page.navigate',{url:'file:///'+path.resolve('test-output/page-audit',page.fixture).replaceAll('\\','/')});
  await new Promise(r=>setTimeout(r,350));
  for(let attempt=0;attempt<100;attempt++){
   const ready=await send('Runtime.evaluate',{expression:"document.readyState==='complete' && !!document.querySelector('.workspace-canvas')",returnByValue:true});
   if(ready.result.value)break;
   await new Promise(r=>setTimeout(r,150));
  }
  const measured=await send('Runtime.evaluate',{expression:`JSON.stringify((()=>{
   const visible=e=>e.getBoundingClientRect().width>0&&getComputedStyle(e).visibility!=='hidden';
   const elements=[...document.querySelectorAll('.workspace-canvas *')].filter(visible);
   const outside=elements.filter(e=>{const r=e.getBoundingClientRect();return r.right>innerWidth+2&&!e.closest('.overflow-x-auto,.record-tabs,.rms-data-table')}).slice(0,8).map(e=>({tag:e.tagName,cls:String(e.className).slice(0,180),text:(e.textContent||'').trim().slice(0,65)}));
   const clipped=elements.filter(e=>e.matches('button,label,h1,h2,h3')&&e.scrollWidth>e.clientWidth+3&&['hidden','clip'].includes(getComputedStyle(e).overflowX)).map(e=>(e.textContent||'').trim().slice(0,70));
   return {overflow:document.documentElement.scrollWidth>innerWidth+2,outside,clipped};
  })())`,returnByValue:true});
  if(!measured.result.value) throw Error(JSON.stringify(measured));
  const result={route:page.route,width,...JSON.parse(measured.result.value)};results.push(result);
  fs.writeFileSync('test-output/page-audit/layout-results.json',JSON.stringify(results,null,2));
  if(result.overflow||result.clipped.length){const shot=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync('test-output/page-audit/'+page.fixture.replace('.html','-'+width+'.png'),Buffer.from(shot.data,'base64'))}
 }
 fs.writeFileSync('test-output/page-audit/layout-results.json',JSON.stringify(results,null,2));
 console.log(JSON.stringify({checks:results.length,failures:results.filter(r=>r.overflow||r.clipped.length)}));
 await send('Browser.close');ws.close();
}
main().catch(e=>{console.error(e);process.exit(1)});
