const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript'),React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
const h=React.createElement,root=path.resolve(__dirname,'..'),cache=new Map(),styles=new Set();
let currentPath='/RMS/candidates';
function resolveAlias(name){const suffix=name.slice(2);const bases=name.startsWith('@/components/')?['src/app/RMS']:name.startsWith('@/app/')?['src/app/HRMS/..','src']:['src/modules/hrms','src/modules/rms','src'];
 if(name.startsWith('@/app/')){const f=path.join(root,'src/app/HRMS',name.slice(6));if(fs.existsSync(f+'.tsx')||fs.existsSync(f+'.ts'))return f;}
 for(const base of bases){const f=path.join(root,base,suffix);if(['','.tsx','.ts','/index.ts','/index.tsx'].some(ext=>fs.existsSync(f+ext)&&fs.statSync(f+ext).isFile()))return f;}throw Error('Unresolved '+name);}
function load(file){if(!path.isAbsolute(file))file=path.join(root,file);if(!fs.existsSync(file)||fs.statSync(file).isDirectory())file=['.tsx','.ts','/index.ts','/index.tsx'].map(ext=>file+ext).find(fs.existsSync);if(!file)throw Error('File missing');if(cache.has(file))return cache.get(file).exports;
 const mod=new Module(file,module);mod.filename=file;mod.paths=Module._nodeModulePaths(path.dirname(file));cache.set(file,mod);const original=mod.require.bind(mod);
 mod.require=name=>{
  if(name==='next/link')return {__esModule:true,default:({children,...p})=>h('a',p,children)};
  if(name==='next/image')return {__esModule:true,default:({src,preload,priority,unoptimized,...p})=>h('img',{...p,src:typeof src==='string'&&src.startsWith('/')?'file:///'+path.join(root,'public',src).replaceAll('\\','/'):src?.src||src})};
  if(name==='next/navigation')return {useParams:()=>({id:'1',details:'1',employeeId:'1',recordId:'1'}),usePathname:()=>currentPath.split('?')[0],useSearchParams:()=>new URLSearchParams(currentPath.split('?')[1]||''),useRouter:()=>({push(){},replace(){},back(){}})};
  if(name.endsWith('.css')){const f=name.startsWith('@/')?path.join(root,'src',name.slice(2)):name.startsWith('.')?path.resolve(path.dirname(file),name):path.join(root,"node_modules",name);styles.add(f);return name.includes('.module.')?{__esModule:true,default:new Proxy({},{get:(_,k)=>k})}:{};}
  if(name.startsWith('@/assets/'))return {src:'file:///'+path.join(root,'src/modules/hrms/assets',name.slice(9)).replaceAll('\\','/'),width:36,height:36};
  if(name.startsWith('@/'))return load(resolveAlias(name));
  if(name.startsWith('.'))return load(path.resolve(path.dirname(file),name));
  return original(name);
 };
 mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,file);return mod.exports;
}
const Shell=load('src/features/workspace/WorkspaceShell.tsx').WorkspaceShell;
const Nav=load('src/features/workspace/ModuleNavigation.tsx').ModuleNavigation;
const Table=load('src/app/RMS/components/common/table/DynamicTable.tsx').default;
const Field=load('src/app/RMS/components/common/SelectionFields.tsx').default;
const Draft=load('src/features/jobs/RecruiterDraft.tsx').RecruiterDraft;
const Button=load('src/app/RMS/components/common/ButtonComponent.tsx').default;
const fields=['Company Name','Job Title','Interview Date','Duration'];
const Branch=load('src/app/HRMS/Admin/OrganizationSetup/_components/branch-form-modal.tsx').BranchFormModal;
const ExitLayout=load('src/app/HRMS/Admin/ExitManagement/layout.tsx').default;
const ExitPage=load('src/app/HRMS/Admin/ExitManagement/dashboard/page.tsx').default;
const EssLayout=load('src/app/HRMS/Admin/EmployeeSelfService/layout.tsx').default;
const EssView=load('src/app/HRMS/Admin/EmployeeSelfService/dashboard/employee-dashboard-view.tsx').EmployeeDashboardView;
const Voice=load('src/features/jobs/VoiceInterviewPanel.tsx').VoiceInterviewPanel;
const Record=load('src/features/workspace/RecordWorkspace.tsx').RecordWorkspace;
const Dashboard=load('src/app/RMS/dashboard/page.tsx').default;
const {Provider}=require('react-redux');
const {makeStore}=load('src/modules/rms/redux/store.ts');
// Read-only synthetic query results for the restored dashboard controls.
const dashboardApi=load('src/modules/rms/redux/services/dashboardApi.ts');
dashboardApi.useGetDashboardCountQuery=()=>({data:{totalJobsCreated:12,totalCandidatesApplied:48,totalInterviewsPending:6,jobsCreatedPercentIncrease:20,candidatesAppliedPercentIncrease:10,interviewsPendingPercentIncrease:-5},refetch:async()=>{}});
dashboardApi.useGetDashboardChartQuery=()=>({data:{data:[{name:'Jan',value:2},{name:'Feb',value:4}]},refetch:async()=>{}});
const samples=[
 ['rms-dashboard','RMS',h(Provider,{store:makeStore()},h(Dashboard))],
 ['voice-interview','RMS',h(Record,{title:'Interview details',subtitle:'Synthetic layout verification',initials:'IN',backHref:'/RMS/interviews',backLabel:'Back to interviews',sections:[{id:'voice',label:'AI voice interview',content:h(Voice,{interviewId:1,defaultOpen:true})},{id:'rounds',label:'Rounds & feedback',content:null},{id:'ai',label:'AI preparation',content:null}]})],
 ['exit-dashboard','HRMS',h(ExitLayout,null,h(ExitPage))],
 ['ess-error','HRMS',h(EssLayout,null,h(EssView,{data:null,error:'Your login is not linked to an employee profile. Ask HR to link your account before using self service.',loading:false,onRetry(){},essBase:'/Admin/EmployeeSelfService'}))],
 ['ess-dashboard','HRMS',h(EssLayout,null,h(EssView,{data:{profile:{firstName:'Alex',displayName:'Alex Morgan',jobTitle:'Product Designer',department:'Design',manager:'Sam Lee'},tasks:{total:4,pending:2},leaveBalances:[{label:'Annual leave',used:3,total:18,color:'#7c3aed'}],payslip:null,team:[],reminders:[],whosOut:[]},error:null,loading:false,onRetry(){},essBase:'/Admin/EmployeeSelfService'}))],
 ['dialog','HRMS',h(Branch,{mode:'create',open:true,onClose(){},onSaved(){}})],
 ['list','RMS',h(React.Fragment,null,h('div',{className:'new-page-heading'},h('div',null,h('h1',null,'Candidates'),h('p',null,'Synthetic records for visual verification.'))),h('div',{className:'rms-list-toolbar'},h('div',{className:'rms-list-search'},h('input',{placeholder:'Search candidates…'})),h('div',{className:'rms-list-actions'},h(Button,{text:'Edit Columns',color:'text-indigo-600'}),h(Button,{text:'New Candidate',bgColor:'bg-indigo-600'}))),h(Table,{columns:[{key:'name',header:'Candidate'},{key:'role',header:'Job title'},{key:'status',header:'Status'},{key:'location',header:'Location'}],data:[{id:1,name:'Alex Morgan',role:'Backend Developer',status:'Unassessed',location:'Hyderabad'},{id:2,name:'Sam Lee',role:'Designer',status:'Interview',location:'Remote'}]}))],
 ['form','RMS',h('div',{className:'rms-form-page'},h('div',{className:'rms-form-header'},h('h1',null,'Create Interview'),h(Button,{text:'Create',bgColor:'bg-indigo-600'})),h('div',{className:'rms-form-fields'},...fields.map((label,i)=>h(Field,{key:label,label,name:'field'+i,type:'text',value:i===0?'Hirava Test':'',onChange(){}}))),h('div',{style:{marginTop:24}},h('label',null,'Email'),h('textarea',{'data-ui':'field',style:{width:'100%',border:'1px solid #e6e8ef',marginTop:8},placeholder:'Interview invitation'})))],
 ['ai','RMS',h(Draft,{kind:'job-description'})],
 ['hrms-module','HRMS',h('div',{className:'module-workspace'},h(Nav,{title:'Employee Management',items:[{href:'/HRMS/Admin/EmployeeManagement/employee-directory',label:'Employee Directory'},{href:'/HRMS/Admin/EmployeeManagement/document-repository',label:'Document Repository'},{href:'/HRMS/Admin/EmployeeManagement/probation-management',label:'Probation Management'},{href:'/HRMS/Admin/EmployeeManagement/self-service-requests',label:'Self Service Requests'}]}),h('div',{className:'new-page-heading'},h('div',null,h('h1',null,'Document Repository'),h('p',null,'Synthetic layout fixture; no employee documents.')),h(Button,{text:'Upload document',bgColor:'bg-indigo-600'})),h(Table,{columns:[{key:'name',header:'Document'},{key:'employee',header:'Employee'},{key:'category',header:'Category'}],data:[{id:1,name:'Employment agreement.pdf',employee:'Alex Morgan',category:'Contract'}]}))],
];
fs.mkdirSync(path.join(root,'test-output/interface'),{recursive:true});
const compiledDir=path.join(root,'.next/static/css');const compiled=fs.existsSync(compiledDir)?fs.readdirSync(compiledDir).filter(n=>n.endsWith('.css')).map(n=>fs.readFileSync(path.join(compiledDir,n),'utf8')).join('\n'):'';
if(!compiled.includes('box-sizing'))throw Error('Production styles are not ready. Wait for the build to finish before rendering previews.');
for(const [name,moduleName,content] of samples){currentPath=name==='exit-dashboard'?'/HRMS/Admin/ExitManagement/dashboard':name.startsWith('ess-')?'/HRMS/Admin/EmployeeSelfService/dashboard':moduleName==='HRMS'?'/HRMS/Admin/EmployeeManagement/document-repository':'/RMS/candidates';const markup=renderToStaticMarkup(h(Shell,{module:moduleName,name:'Layout reviewer',role:'admin'},content));let css=compiled+'\n'+[...styles].map(p=>fs.readFileSync(p,'utf8')).join('\n')+'\n'+fs.readFileSync(path.join(root,'src/features/workspace/interface.css'),'utf8');css=css.replaceAll('/brand/inter-latin.woff2','file:///'+path.join(root,'public/brand/inter-latin.woff2').replaceAll('\\','/'));
 fs.writeFileSync(path.join(root,`test-output/interface/${name}.html`),`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head><body>${markup}</body></html>`);}
console.log('Rendered actual dashboard pages and shared component families with synthetic data. No requests or mutations.');



const assert=require('node:assert/strict');
const Ess=load('src/app/HRMS/Admin/EmployeeSelfService/_components/employee-self-service-subnav.tsx').EmployeeSelfServiceSubnav;
currentPath='/HRMS/Admin/EmployeeSelfService/my-tasks';
const ess=renderToStaticMarkup(h(Ess));
assert(ess.includes('href="/HRMS/Admin/EmployeeSelfService/my-tasks"'));
assert.equal((ess.match(/aria-current="page"/g)||[]).length,1);
const Recruitment=load('src/app/HRMS/Admin/Recruitment/_components/recruitment-subnav.tsx').RecruitmentSubnav;
currentPath='/HRMS/Admin/Recruitment/job-openings';
assert.equal((renderToStaticMarkup(h(Recruitment)).match(/aria-current="page"/g)||[]).length,1);
console.log('Admin ESS destinations and default recruitment tab verified.');
const {essBaseFromPathname,joinEssPath}=load('src/modules/hrms/lib/ess-base.ts');
assert.equal(joinEssPath(essBaseFromPathname('/HRMS/Employee/my-tasks'),'my-profile'),'/HRMS/Employee/my-profile');
assert.equal(joinEssPath(essBaseFromPathname('/HRMS/Admin/EmployeeSelfService/dashboard'),'my-profile'),'/HRMS/Admin/EmployeeSelfService/my-profile');
const failedDashboard=renderToStaticMarkup(h(EssView,{data:null,error:'Could not load dashboard data.',loading:false,onRetry(){},essBase:'/Admin/EmployeeSelfService'}));
assert(!failedDashboard.includes('No payroll on file'));
assert(!failedDashboard.includes('Welcome back'));
assert(failedDashboard.includes('Try again'));
console.log('ESS portal links and failure-state content verified.');
const voice=renderToStaticMarkup(h(Voice,{interviewId:1,defaultOpen:true}));
assert(/<details[^>]*open/.test(voice));
for(const label of ['AI voice interview','Reviewed questions','Session limit','Create interview link'])assert(voice.includes(label));
const interviewSource=fs.readFileSync(path.join(root,'src/app/RMS/interviews/[details]/[id]/page.tsx'),'utf8');
assert(interviewSource.includes('id:"voice",label:"AI voice interview"'));
assert(interviewSource.includes('interviewId={Number(data.data.id)} defaultOpen'));
assert(interviewSource.includes('showVoiceInterview={false}'));
const dashboardSource=fs.readFileSync(path.join(root,'src/app/RMS/dashboard/page.tsx'),'utf8');
assert(dashboardSource.includes('<JobStatistics/>')&&dashboardSource.includes('<BarChart/>'));
console.log('Visible voice-agent entry point and restored dashboard widgets verified.');

module.exports={load,Shell,styles,setPath:value=>{currentPath=value}};
