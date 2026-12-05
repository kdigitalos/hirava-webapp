const fs=require('fs'),path=require('path'),Module=require('module'),ts=require('typescript'),React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
const file=path.resolve('src/app/platform/registrations/page.tsx');
let status=403;
const m=new Module(file,module);m.filename=file;m.paths=module.paths;
m.require=name=>{
 if(name==='./ReviewActions'){const f=path.resolve('src/app/platform/registrations/ReviewActions.tsx');const child=new Module(f,module);child.filename=f;child.paths=module.paths;child.require=m.require;child._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,f);return child.exports;}
 if(name==='next/navigation')return {useRouter:()=>({refresh(){}})};
 if(name==='next/link')return {__esModule:true,default:({children,...props})=>React.createElement('a',props,children)};
 if(name==='next/image')return {__esModule:true,default:props=>React.createElement('img',{...props,src:'file:///'+path.resolve('public'+props.src).replaceAll('\\','/')})};
 if(name.endsWith('.css'))return {__esModule:true,default:new Proxy({},{get:(_,k)=>k})};
 if(name==='@/lib/backend')return {backendResponse:async()=>({status,ok:status===200,json:async()=>({total:1,items:[{id:'synthetic',companyName:'Example Company',primaryContactName:'Sample Contact',primaryContactEmail:'sample@example.com',productRequired:'RMS_HRMS',subscriptionPlan:'ANNUAL',status:'NEW',rmsUserCount:12,hrmsUserCount:80,registeredAddress:'Example address',corporateSameAsRegistered:true}]})})};
 return require(name);
};
m._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,file);
(async()=>{fs.mkdirSync('test-output/platform',{recursive:true});for(const code of [403,200]){status=code;const html=renderToStaticMarkup(await m.exports.default({searchParams:Promise.resolve({})}));fs.writeFileSync(`test-output/platform/${code}.html`,`<html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;font-family:Arial,sans-serif} ${fs.readFileSync('src/app/platform/registrations/registrations.module.css','utf8')}</style>${html}</html>`)}console.log('Created restricted and synthetic populated fixtures');})();
