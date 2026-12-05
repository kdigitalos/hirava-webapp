const fs = require('node:fs'), path = require('node:path');
async function main() {
 const tab=await(await fetch('http://127.0.0.1:9229/json/new?about:blank',{method:'PUT'})).json();
 const ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject});
 let id=0;const pending=new Map();ws.onmessage=event=>{const msg=JSON.parse(event.data), task=pending.get(msg.id);if(task){pending.delete(msg.id);msg.error?task.reject(msg.error):task.resolve(msg.result)}};
 const send=(method,params={})=>new Promise((resolve,reject)=>{const key=++id;pending.set(key,{resolve,reject});ws.send(JSON.stringify({id:key,method,params}))});
 const evaluate=async expression=>(await send('Runtime.evaluate',{expression,returnByValue:true})).result.value;
 await send('Page.enable');const results=[];
 for(const width of [1440,768,390,320]){
  await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:width<500});
  await send('Page.navigate',{url:'file:///'+path.resolve('test-output/interface/overlaps.html').replaceAll('\\','/')});
  for(let attempt=0;attempt<30;attempt++){if(await evaluate('!!document.querySelector("canvas")'))break;await new Promise(resolve=>setTimeout(resolve,200))}
  const metrics=await evaluate(`JSON.stringify({overflow:document.documentElement.scrollWidth>innerWidth,
   pipeline:[...document.querySelectorAll('.pipeline-bar-row dt')].map(label=>({text:label.textContent,clear:label.scrollWidth<=label.clientWidth&&label.getBoundingClientRect().right<=innerWidth})),
   inputs:[...document.querySelectorAll('.field-check')].map(field=>{const input=field.querySelector('input'),icon=field.querySelector('svg');return {padding:parseFloat(getComputedStyle(input).paddingLeft),clear:input.getBoundingClientRect().left+parseFloat(getComputedStyle(input).paddingLeft)>=icon.getBoundingClientRect().right+4}}),
   charts:[...document.querySelectorAll('.status-pie')].map(chart=>({separate:chart.querySelector('.status-pie-legend').getBoundingClientRect().bottom<chart.querySelector('.status-pie-plot').getBoundingClientRect().top})),
   populated:!!document.querySelector('[data-case=populated] canvas'),donut:!!document.querySelector('[data-case=donut] canvas'),
   empty:document.querySelector('[data-case=empty]').textContent.includes('No data for this period.')&&!document.querySelector('[data-case=empty] canvas'),
   error:document.querySelector('[data-case=error]').textContent.includes('Could not load chart data.')})`);
  const item={width,...JSON.parse(metrics)};
  await evaluate(`document.querySelector('[data-case=populated] button').click()`);
  await new Promise(resolve=>setTimeout(resolve,1200));
  item.legendToggle=await evaluate(`document.querySelector('[data-case=populated] button').getAttribute('aria-pressed')==='false'`);
  item.passed=item.pipeline.length===5&&item.pipeline.every(label=>label.clear)&&!item.overflow&&item.inputs.every(field=>field.clear)&&item.charts.every(chart=>chart.separate)&&item.populated&&item.donut&&item.empty&&item.error&&item.legendToggle;
  results.push(item);
  const shot=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync('test-output/interface/overlaps-'+width+'.png',Buffer.from(shot.data,'base64'));
 }
 fs.writeFileSync('test-output/interface/overlap-results.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results));
 await send('Browser.close');ws.close();if(results.some(item=>!item.passed))process.exitCode=1;
}
main().catch(error=>{console.error(error);process.exitCode=1});
