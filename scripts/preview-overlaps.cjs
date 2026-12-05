// Render the real interactive chart with synthetic data; no API or AI calls.
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript');
const { webpack } = require('next/dist/compiled/webpack/webpack');
const root = path.resolve(__dirname, '..'), out = path.join(root, 'test-output/interface');
fs.mkdirSync(out, { recursive: true });
const source = fs.readFileSync(path.join(root, 'src/features/workspace/StatusPieChart.tsx'), 'utf8').replace('import "./status-pie-chart.css";', '');
fs.writeFileSync(path.join(out, 'status-chart.cjs'), ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText);
const pipeline=fs.readFileSync(path.join(root,'src/features/workspace/PipelineBars.tsx'),'utf8').replace('import "./pipeline-bars.css";','');
fs.writeFileSync(path.join(out,'pipeline.cjs'),ts.transpileModule(pipeline,{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText);
fs.writeFileSync(path.join(out, 'overlaps-entry.cjs'), `
const React=require('react'), {createRoot}=require('react-dom/client'), Chart=require('./status-chart.cjs').default, {PipelineBars}=require('./pipeline.cjs');
const h=React.createElement, data=['Hired','Rejected','Offer','Interview','Withdraw'].map((name,i)=>({name,value:i+1}));
createRoot(document.getElementById('root')).render(h('main',null,
 h('h1',null,'Layout verification'),
 ...['pl-9','pl-10','pl-11'].map(padding=>h('div',{className:'relative field-check',key:padding},h('svg',{className:'absolute left-3.5 top-1/2 -translate-y-1/2',width:15,height:15,'aria-hidden':true},h('circle',{cx:6,cy:6,r:5,stroke:'currentColor',fill:'none'})),h('input',{'data-ui':'field',className:'w-full py-2.5 pr-4 '+padding,placeholder:'Search Employee'}))),
 h('section',{'data-case':'pipeline'},h(PipelineBars,{data:['Shortlisted','Interviewed','Selected','Unassessed','Rejected'].map((label,i)=>({label,value:i+1}))})),
 h('section',{'data-case':'populated'},h(Chart,{data})),
 h('section',{'data-case':'donut'},h(Chart,{data,donut:true})),
 h('section',{'data-case':'empty'},h(Chart,{data:data.map(item=>({...item,value:0}))})),
 h('section',{'data-case':'error'},h(Chart,{data,error:true}))
));
`);
webpack({ mode:'development', devtool:false, entry:path.join(out,'overlaps-entry.cjs'), output:{path:out,filename:'overlaps-bundle.js'}, optimization:{minimize:false} }, (error,stats)=>{
 if(error||stats.hasErrors()) { console.error(error||stats.toString({all:false,errors:true})); process.exitCode=1; return; }
 const cssDir=path.join(root,'.next/static/css');
 const pipelineCss=fs.readFileSync(path.join(root,'src/features/workspace/pipeline-bars.css'),'utf8');
 const css=pipelineCss+'\n'+fs.readdirSync(cssDir).filter(name=>name.endsWith('.css')).map(name=>fs.readFileSync(path.join(cssDir,name),'utf8')).join('\n');
 if(!css.includes('box-sizing'))throw Error('Wait for production styles.');
 fs.writeFileSync(path.join(out,'overlaps.html'),`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}\n${fs.readFileSync(path.join(root,'src/features/workspace/status-pie-chart.css'),'utf8')}\nbody{margin:0;background:#f4f5f9}main{max-width:460px;margin:24px auto;padding:16px}section{padding:20px;margin-top:20px;background:white;border-radius:16px}.field-check{margin:12px 0}</style></head><body><div id="root"></div><script src="overlaps-bundle.js"></script></body></html>`);
 console.log('Interactive chart and search fixtures ready.');
});
