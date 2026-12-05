// Source-level presentation migration. Never changes handlers, data, or routes.
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const changed=[];
function walk(dir) { for (const entry of fs.readdirSync(dir,{withFileTypes:true})) {
 const p=path.join(dir,entry.name);
 if(entry.isDirectory()) { if(!['generated','workspace'].includes(entry.name)) walk(p); continue; }
 if(!p.endsWith('.tsx')) continue;
 let s=fs.readFileSync(p,'utf8'); const source=ts.createSourceFile(p,s,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX); const edits=[];
 function visit(n) {
  if(ts.isJsxOpeningElement(n)||ts.isJsxSelfClosingElement(n)) {
   const tag=n.tagName.getText(source); const attrs=n.attributes.properties;
   const attr=name=>attrs.find(a=>ts.isJsxAttribute(a)&&a.name.getText(source)===name);
   const c=attr('className')?.initializer; const cls=c?.getText(source)||'';
   const role=attr('role')?.initializer?.getText(source)||'';
   let ui=null;
   if(['input','select','textarea'].includes(tag))ui='field';
   if(tag==='button')ui='button';
   if(tag==='table')ui='table';
   if(tag==='h1')ui='title';
   if(tag==='h2')ui='section-title';
   if(['div','section','main','form','aside','article'].includes(tag)) {
    if(/bg-white/.test(cls)&&/rounded/.test(cls)&&/border|shadow/.test(cls))ui='surface';
    if(/fixed/.test(cls)&&/inset-0/.test(cls))ui='overlay';
    if(role.includes('dialog'))ui='dialog';
    if(/^("|')(flex flex-col gap-\d+ )?p-6 md:p-8\1$/.test(cls))ui='page';
   }
   if(ui&&!attr('data-ui')) {
    let extra=` data-ui="${ui}"`;
    if(ui==='button'&&c&&ts.isStringLiteral(c)&&!attr('data-variant')) {
     if(/(?:^| )bg-(?:indigo|violet|purple)-(?:500|600|700)(?: |$)|bg-\[#(?:5F65FA|4F46E5|5F59FF)\]/i.test(c.text))extra+=' data-variant="primary"';
     else if(/border/.test(c.text)&&/bg-white/.test(c.text))extra+=' data-variant="secondary"';
    }
    edits.push([n.tagName.end,extra]);
   }
  }
  ts.forEachChild(n,visit);
 }
 visit(source); if(edits.length){for(const [i,t] of edits.sort((a,b)=>b[0]-a[0]))s=s.slice(0,i)+t+s.slice(i);fs.writeFileSync(p,s);changed.push({file:path.relative(root,p).replaceAll('\\','/'),hooks:edits.length});}
}}
walk(path.join(root,'src/app'));walk(path.join(root,'src/features'));
fs.writeFileSync(path.join(root,'docs/interface-migration.json'),JSON.stringify(changed,null,2));
console.log(`${changed.length} components migrated; ${changed.reduce((n,r)=>n+r.hooks,0)} presentation hooks.`);
