const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const root=path.resolve(__dirname,'..');
const before=JSON.parse(fs.readFileSync(path.join(root,'../tmp/new-design-source-before.json'),'utf8'));
function handlers(file,s){const source=ts.createSourceFile(file,s,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),out=[];function visit(n){if(ts.isJsxAttribute(n)&&/^on[A-Z]/.test(n.name.getText(source)))out.push(n.getText(source).replace(/\s+/g,' '));ts.forEachChild(n,visit);}visit(source);return out.sort();}
const differences=[];let checked=0;
for(const [file,source] of Object.entries(before)){
 const p=path.join(root,file);if(!fs.existsSync(p)){differences.push({file,issue:'missing source'});continue;}
 const old=handlers(file,source),now=handlers(file,fs.readFileSync(p,'utf8'));checked++;
 const missing=old.filter(h=>!now.includes(h));if(missing.length)differences.push({file,missing});
}
const missingPages=[];
function walk(dir){for(const item of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,item.name);if(item.isDirectory())walk(p);else if(item.name==='page.tsx'){const rel=path.relative(path.join(root,'../hirava-webapp'),p);if(!fs.existsSync(path.join(root,rel)))missingPages.push(rel);}}}
walk(path.join(root,'../hirava-webapp/src/app'));
const report={checked,missingPages,handlerDifferences:differences};
fs.writeFileSync(path.join(root,'test-output/interface/source-parity.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
if(missingPages.length)process.exitCode=1;
