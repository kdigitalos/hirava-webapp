const fs = require('node:fs');
const path = require('node:path');
async function main() {
  const tab = await (await fetch('http://127.0.0.1:9229/json/new?about:blank', { method: 'PUT' })).json();
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let id = 0;
  const pending = new Map();
  ws.onmessage = event => { const msg = JSON.parse(event.data); const task = pending.get(msg.id); if (task) { pending.delete(msg.id); msg.error ? task.reject(msg.error) : task.resolve(msg.result); } };
  const send = (method, params = {}) => new Promise((resolve,reject) => { const key=++id; pending.set(key,{resolve,reject}); ws.send(JSON.stringify({id:key,method,params})); });
  await send('Page.enable');
  const results = [];
  const families=process.argv.slice(2).length?process.argv.slice(2):['exit-dashboard','ess-dashboard','ess-error'];
  for (const [moduleName, width, height] of families.flatMap(name=>[[name,1440,1000],[name,390,844]])) {
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<500});
    await send('Page.navigate',{url:'file:///' + path.resolve(`test-output/interface/${moduleName}.html`).replaceAll('\\','/')});
    await new Promise(resolve=>setTimeout(resolve,400));
    const size = await send('Runtime.evaluate',{expression:'JSON.stringify({width:innerWidth,content:document.documentElement.scrollWidth,height:innerHeight,navBottom:document.querySelector(".module-navigation")?.getBoundingClientRect().bottom??0,pageTop:document.querySelector(".exit-dashboard,.ess-dashboard,.record-workspace,.new-dashboard,.new-page-heading")?.getBoundingClientRect().top??0,navHeight:document.querySelector(".module-navigation")?.getBoundingClientRect().height??0})',returnByValue:true});
    const dimensions = JSON.parse(size.result.value);
    results.push({module:moduleName,...dimensions,passed:dimensions.content<=width && dimensions.pageTop>=dimensions.navBottom && dimensions.navHeight<160});
    const screenshot = await send('Page.captureScreenshot',{format:'png'});
    fs.writeFileSync(`test-output/interface/${moduleName}-${width<500?'mobile':'desktop'}.png`,Buffer.from(screenshot.data,'base64'));
  }
  fs.writeFileSync('test-output/interface/layout-results.json',JSON.stringify(results,null,2));
  console.log(JSON.stringify(results));
  await send('Browser.close');
  ws.close();
  if(results.some(r=>!r.passed)) process.exitCode=1;
}
main().catch(error=>{console.error(error);process.exit(1)});

