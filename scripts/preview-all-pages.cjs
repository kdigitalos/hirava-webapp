// Read-only SSR inventory. Effects do not run; no production session/data is used.
const fs=require('node:fs'),path=require('node:path'),React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
const {load,Shell,styles,setPath}=require('./preview-interface.cjs');
const {Provider}=require('react-redux'),{makeStore}=load('src/modules/rms/redux/store.ts');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output/page-audit');fs.mkdirSync(out,{recursive:true});
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(item=>item.isDirectory()?walk(path.join(dir,item.name)):[path.join(dir,item.name)]);}
const results=[];
for(const file of walk(path.join(root,'src/app')).filter(file=>/[/\\](RMS|HRMS)[/\\].*[/\\]page.tsx$/.test(file))){
 const route='/'+path.relative(path.join(root,'src/app'),path.dirname(file)).replaceAll('\\','/');
 if(process.argv[2] && route!==process.argv[2])continue;
 const name=route.slice(1).replaceAll('/','--');
 try{
  if(/\basync\b|\bredirect\(/.test(fs.readFileSync(file,'utf8')) && !/["']use client["']/.test(fs.readFileSync(file,'utf8'))) {results.push({route,status:'server-or-wrapper',file:path.relative(root,file)});continue;}
  setPath(route);const Page=load(file).default;
  const content=renderToStaticMarkup(React.createElement(Provider,{store:makeStore()},React.createElement(Shell,{module:route.startsWith('/HRMS')?'HRMS':'RMS',name:'Layout review',role:'admin'},React.createElement(Page))));
  const css=fs.readdirSync(path.join(root,'.next/static/css')).filter(n=>n.endsWith('.css')).map(n=>fs.readFileSync(path.join(root,'.next/static/css',n),'utf8')).join('\n')+'\n'+[...styles].map(p=>fs.readFileSync(p,'utf8')).join('\n');
  fs.writeFileSync(path.join(out,name+'.html'),`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head><body>${content}</body></html>`);
  results.push({route,status:'rendered-initial-state',fixture:name+'.html'});
 }catch(error){results.push({route,status:'needs-authenticated-or-interactive-review',reason:error.message.slice(0,180)});}
}
if(!process.argv[2])fs.writeFileSync(path.join(out,'coverage.json'),JSON.stringify(results,null,2));
console.log(JSON.stringify(results.reduce((summary,item)=>(summary[item.status]=(summary[item.status]||0)+1,summary),{})));
