// Exercise the real job form with synthetic API responses. No live data/provider calls.
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript');
const { webpack } = require('next/dist/compiled/webpack/webpack');
const root = path.resolve(__dirname, '..'), out = path.join(root, 'test-output/job-import');
fs.mkdirSync(out, { recursive: true });
let source = fs.readFileSync(path.join(root, 'src/features/jobs/JobWorkspace.tsx'), 'utf8');
source = source.replace(/import "\.\/job-workspace.css";/, '')
  .replace(/import Link from "next\/link";/, 'const Link = () => null;')
  .replace(/import \{ RecordWorkspace, RecordCard, RecordMetric \}[^;]+;/, 'const RecordWorkspace = () => null, RecordCard = () => null, RecordMetric = () => null;')
  .replace(/import \{ useRouter, useSearchParams \}[^;]+;/, 'const useRouter = () => ({replace: url => {window.savedRoute = url}, push: () => {}}), useSearchParams = () => new URLSearchParams(window.location.search);')
  .replace(/import \{ CustomFieldEditor \}[^;]+;/, 'const CustomFieldEditor = () => <input type="hidden" name="extra_fields" value="{}" readOnly />;')
  .replace(/import \{ (PublicApplicationLink|CandidateRecommendations|JobDistribution|RecruiterDraft) \}[^;]+;/g, 'const $1 = () => null;')
  .replace(/import \{ aiStyles as ui \}[^;]+;/, 'const ui = {};');
const compile = value => ts.transpileModule(value, { compilerOptions: { target: ts.ScriptTarget.ES2017, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
fs.writeFileSync(path.join(out, 'JobWorkspace.cjs'), compile(source));
fs.writeFileSync(path.join(out, 'job-validation.js'), compile(fs.readFileSync(path.join(root, 'src/features/jobs/job-validation.ts'), 'utf8')));
fs.writeFileSync(path.join(out, 'entry.cjs'), `
const React=require('react'), {createRoot}=require('react-dom/client'), Job=require('./JobWorkspace.cjs').default;
window.fetch=async (url, init={})=>{
 let body=[];
 if(url.endsWith('/auth/me'))body={id:'synthetic-recruiter',role:'recruiter'};
 else if(url.includes('/job-aliases/'))body={id:'existing-job',legacy_id:999,title:'Existing role',description:'An existing saved job description.',status:'draft',version:1,job_details:{job_type:'FULL_TIME',work_mode:'ON_SITE',currency:'SEK',notice_period:'45 days',experience_years:0,no_of_openings:2,logo:'google'}};
 else if(url.endsWith('/job-document')){
  window.uploaded=init.body.get('file').name;
  await new Promise(resolve=>setTimeout(resolve,500));
  if(window.failImport)return new Response(JSON.stringify({detail:'The document could not be read.'}),{status:422});
  body={fields:{title:'Imported engineer',description:'Build reliable software services using Python and SQL.',company_name:'Synthetic Co',location:'Hyderabad',no_of_openings:3,job_type:'Contract',work_mode:'Work from Home',experience_years:3,notice_period:'30 days',currency:'INR',required_skills:['Python','SQL']},warnings:[]};
  body.warnings=['Company department and salary were not specified in the document.'];
 } else if((url.endsWith('/requisitions')&&init.method==='POST')||init.method==='PATCH'){
  window.savedBody=JSON.parse(init.body);body={...window.savedBody,id:'synthetic-job',legacy_id:999,status:'draft',version:1};
 }
 return new Response(JSON.stringify(body),{status:200,headers:{'content-type':'application/json'}});
};
const editing=new URLSearchParams(window.location.search).get('edit')==='true';
createRoot(document.getElementById('root')).render(React.createElement(Job,{startNew:!editing,initialAlias:editing?'999':undefined}));
`);
webpack({mode:'development',devtool:false,entry:path.join(out,'entry.cjs'),output:{path:out,filename:'bundle.js'},optimization:{minimize:false}},(error,stats)=>{
 if(error||stats.hasErrors()){console.error(error||stats.toString({all:false,errors:true}));process.exitCode=1;return;}
 const cssDir=path.join(root,'.next/static/css');
 const css=fs.readdirSync(cssDir).filter(name=>name.endsWith('.css')).map(name=>fs.readFileSync(path.join(cssDir,name),'utf8')).join('\n');
 fs.writeFileSync(path.join(out,'index.html'), '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css+'\n'+fs.readFileSync(path.join(root,'src/features/jobs/job-workspace.css'),'utf8')+'\nbody{margin:0;background:#f6f7fa}main{max-width:1050px;margin:24px auto;padding:16px}</style></head><body><main id="root"></main><script src="bundle.js"></script></body></html>');
 console.log('Job form fixture ready.');
});
