const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const React = require('react');
const {renderToStaticMarkup} = require('react-dom/server');
const el = React.createElement;
function load(relative) {
  const file=path.resolve(relative), mod=new Module(file,module);
  mod.filename=file;mod.paths=Module._nodeModulePaths(path.dirname(file));
  const original=mod.require.bind(mod);
  mod.require=name=>{
    if(name==='next/link')return {__esModule:true,default:({children,...props})=>el('a',props,children)};
    if(name==='next/navigation')return {usePathname:()=>'/RMS/candidates/8/15'};
    if(name.endsWith('.css'))return {};
    return original(name);
  };
  mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,file);
  return mod.exports;
}
const {WorkspaceShell}=load('src/features/workspace/WorkspaceShell.tsx');
const {RecordWorkspace,RecordCard,RecordMetric,RecordLink}=load('src/features/workspace/RecordWorkspace.tsx');
const HiringFlow=load('src/app/RMS/components/candidates/HiringFlowList.tsx').default;
const fields=[['First name','Alex'],['Last name','Morgan'],['Current location','Hyderabad'],['Skills','Python, Django, SQL'],['Experience','2 years'],['Contact status','Not contacted']];
const profile=el(RecordCard,{title:'Candidate profile',caption:'Synthetic data for layout verification.'},el('div',{className:'record-fields'},...fields.map(([label,value])=>el('div',{key:label},el('p',null,label),el('p',{style:{marginTop:8}},value)))));
const record=el(RecordWorkspace,{title:'Alex Morgan',subtitle:'Backend Developer / Preview application',initials:'AM',backHref:'#',backLabel:'Back to candidates',badges:el('span',null,'Unassessed'),actions:el(React.Fragment,null,el('button',{className:'record-secondary'},'Edit profile'),el('button',{className:'record-primary'},'Schedule interview')),summary:el(React.Fragment,null,...[['Email','alex@example.test'],['Phone','Not provided'],['Applying for','Backend Developer'],['Application status','Unassessed']].map(([label,value])=>el(RecordMetric,{key:label,label},value))),aside:el(React.Fragment,null,el(RecordCard,{title:'Hiring flow',caption:'Interview stages for this application.'},el(HiringFlow,{l1:{},candidateOverallStatus:'Unassessed',hiringFlow:'L1-L2-L3',handelOnSchedule:()=>{}})),el(RecordCard,{title:'Related records'},el(RecordLink,{href:'#'},'View job opening'),el(RecordLink,{href:'#'},'View job interviews'))),sections:[{id:'profile',label:'Overview',content:profile},{id:'assessment',label:'AI assessment',content:el(RecordCard,{title:'Candidate assessment'},'No assessment in this fixture.')},{id:'documents',label:'Documents',content:el(RecordCard,{title:'Application documents'},'No documents in this fixture.')},{id:'consent',label:'Consent & records',content:el(RecordCard,{title:'Consent records'},'No consent in this fixture.')}]});
const html=renderToStaticMarkup(el(WorkspaceShell,{module:'RMS',name:'Layout reviewer',role:'admin'},record));
const css=['src/features/workspace/workspace.css','src/features/workspace/records.css'].map(file=>fs.readFileSync(file,'utf8')).join('\n');
fs.mkdirSync('test-output/workspace',{recursive:true});
fs.writeFileSync('test-output/workspace/candidate-record.html',`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0}a{text-decoration:none}button,input,select{font:inherit}button{border:0;background:transparent}p,h1,h2,h3{margin:0}${css}</style></head><body>${html}</body></html>`);
console.log('Rendered actual record components with synthetic data.');
