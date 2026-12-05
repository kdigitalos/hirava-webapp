// Read-only inventory. Source preservation does not prove signed-in workflow behavior.
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const root=path.resolve(__dirname,'..'),old=path.resolve(root,'../hirava-webapp/src'),next=path.join(root,'src');
function inventory(base){const files=new Map(),apis=new Set(),features=new Set();
 function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){if(e.name==='generated')continue;const f=path.join(dir,e.name);if(e.isDirectory())walk(f);else if(/\.(tsx?|css)$/.test(f)){const relative=path.relative(base,f);files.set(relative,fs.readFileSync(f,'utf8'));if(!/\.tsx?$/.test(f))continue;const ast=ts.createSourceFile(f,files.get(relative),99,true,f.endsWith('tsx')?4:3);function visit(n){if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)){if(n.text.startsWith('/api/'))apis.add(n.text);}if(ts.isImportDeclaration(n)&&n.moduleSpecifier.text?.startsWith('@/features/'))features.add(n.moduleSpecifier.text);ts.forEachChild(n,visit)}visit(ast)}}}walk(base);return {files,apis,features};}
const a=inventory(old),b=inventory(next);
const report={originalFiles:a.files.size,originalPageCount:[...a.files.keys()].filter(f=>f.endsWith('page.tsx')).length,missingFiles:[...a.files.keys()].filter(f=>!b.files.has(f)),missingLiteralApiPaths:[...a.apis].filter(x=>!b.apis.has(x)),missingFeatureImports:[...a.features].filter(x=>!b.features.has(x))};
fs.mkdirSync(path.join(root,'test-output/interface'),{recursive:true});fs.writeFileSync(path.join(root,'test-output/interface/feature-parity.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
if(report.missingFiles.length||report.missingLiteralApiPaths.length||report.missingFeatureImports.length)process.exitCode=1;
