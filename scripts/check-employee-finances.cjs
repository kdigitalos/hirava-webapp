// Isolated browser regression check; synthetic responses, no live employee records.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const ts = require('typescript'), { webpack } = require('next/dist/compiled/webpack/webpack');
const root = path.resolve(__dirname, '..'), out = path.join(root, 'test-output/employee-finances');
async function main() {
  fs.mkdirSync(out, { recursive: true });
  const source = fs.readFileSync(path.join(root, 'src/app/HRMS/Employee/payslips-docs/page.tsx'), 'utf8');
  fs.writeFileSync(path.join(out, 'page.cjs'), ts.transpileModule(source, { compilerOptions: {
    target: ts.ScriptTarget.ES2017, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX,
  }}).outputText);
  fs.writeFileSync(path.join(out, 'entry.cjs'), `
    const React = require('react'), { createRoot } = require('react-dom/client'), Page = require('./page.cjs').default;
    window.mode = 'empty'; window.requests = [];
    window.fetch = async url => {
      window.requests.push(url);
      await new Promise(resolve => setTimeout(resolve, 100));
      if (window.mode === 'error') return new Response('{}', {status: 500});
      if (url.includes('/download')) return new Response('synthetic file');
      if (url.includes('employee-documents')) return new Response(JSON.stringify(window.mode === 'saved'
        ? [{id:'own-doc',title:'Saved HR letter',originalFilename:'letter.txt',documentType:'Letter'}] : []));
      return new Response(JSON.stringify({employeeLinked:window.mode !== 'unlinked',compensation: {
        grossSalary: window.mode === 'saved' ? 73125 : null, deductionsAmount: window.mode === 'saved' ? 0 : null,
        netPay:null,payFrequency:window.mode === 'saved' ? 'Monthly' : '',deductionsDescription:''
      }}));
    };
    createRoot(document.getElementById('root')).render(React.createElement(Page));
  `);
  await new Promise((resolve, reject) => webpack({mode:'development',devtool:false,entry:path.join(out,'entry.cjs'),
    output:{path:out,filename:'bundle.js'}}, (error,stats) => error || stats.hasErrors() ? reject(error || stats.toString()) : resolve()));
  const cssDir = path.join(root,'.next/static/css');
  const css = fs.readdirSync(cssDir).filter(name => name.endsWith('.css')).map(name => fs.readFileSync(path.join(cssDir,name),'utf8')).join('\n');
  fs.writeFileSync(path.join(out,'index.html'), '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css+'</style><div id="root"></div><script src="bundle.js"></script>');
  const tab = await (await fetch('http://127.0.0.1:9230/json/new?about:blank',{method:'PUT'})).json();
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((resolve,reject) => {ws.onopen=resolve;ws.onerror=reject;});
  let id=0; const pending=new Map();
  ws.onmessage = event => {const m=JSON.parse(event.data), p=pending.get(m.id); if(p){pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}};
  const send=(method,params={})=>new Promise((resolve,reject)=>{const key=++id;pending.set(key,{resolve,reject});ws.send(JSON.stringify({id:key,method,params}));});
  const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value;};
  const wait=async expression=>{for(let i=0;i<80;i++){if(await evaluate(expression))return;await new Promise(r=>setTimeout(r,100));}throw Error(expression);};
  const click=label=>evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent==="+JSON.stringify(label)+").click()");
  try {
    for (const width of [1440,390]) {
      await send('Emulation.setDeviceMetricsOverride',{width,height:850,deviceScaleFactor:1,mobile:width<500});
      await send('Page.navigate',{url:'file:///'+path.join(out,'index.html').replaceAll('\\','/')});
      await wait("document.body.textContent.includes('Payslips are not available yet')");
      await click('Pay Structure'); await wait("document.body.textContent.includes('Not provided')");
      assert.equal(await evaluate("document.body.textContent.includes('52,000')"),false);
      await evaluate("window.mode='saved'"); await click('Pay Structure');
      await wait("document.body.textContent.includes('73,125')");
      assert.equal(await evaluate("document.body.textContent.includes('₹0.00') && document.body.textContent.includes('Not provided')"),true);
      assert.equal(await evaluate("document.documentElement.scrollWidth>innerWidth"),false);
      const shot=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,'saved-'+width+'.png'),Buffer.from(shot.data,'base64'));
      await click('Documents'); await wait("document.body.textContent.includes('Saved HR letter')");
      await click('Download'); await wait("window.requests.some(url=>url==='/api/employee-documents/own-doc/download?download=1')");
      await evaluate("window.mode='error'"); await click('Documents'); await wait("document.body.textContent.includes('Try again')");
      assert.equal(await evaluate("document.body.textContent.includes('Saved HR letter')"),false);
      await evaluate("window.mode='empty'"); await click('Try again'); await wait("document.body.textContent.includes('No documents uploaded')");
      await evaluate("window.mode='unlinked'"); await click('Pay Structure'); await wait("document.body.textContent.includes('Employee profile not linked')");
      console.log('Employee finances states passed at '+width+'px');
    }
  } finally { await send('Browser.close'); ws.close(); }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
