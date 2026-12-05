// Render the real shared shell with fixture content for isolated layout review.
// This is not an application route and does not bypass authentication.
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const output = path.resolve('test-output/workspace');
fs.mkdirSync(output, { recursive: true });
for (const moduleName of ['RMS', 'HRMS']) {
  const file = path.resolve('src/features/workspace/WorkspaceShell.tsx');
  const compiled = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true }
  }).outputText;
  const mod = new Module(file, module);
  mod.filename = file;
  mod.paths = Module._nodeModulePaths(path.dirname(file));
  const originalRequire = mod.require.bind(mod);
  mod.require = name => {
    if (name === 'next/link') return { __esModule: true, default: ({ children, ...props }) => React.createElement('a', props, children) };
    if (name === 'next/navigation') return { usePathname: () => moduleName === 'RMS' ? '/RMS/dashboard' : '/HRMS/payroll' };
    if (name.endsWith('.css')) return {};
    return originalRequire(name);
  };
  mod._compile(compiled, file);
  const title = moduleName === 'RMS' ? 'Dashboard' : 'Payroll';
  const fixture = React.createElement('div', { dangerouslySetInnerHTML: { __html: `<div class="new-page-heading"><div><h1>${title}</h1><p>Layout verification fixture — no production data.</p></div></div><section class="new-metrics">${['Overview', 'Pending review', 'Completed'].map((label, i) => `<article class="new-metric ${['purple','green','blue'][i]}"><div>${label}</div><strong>—</strong><small>No fixture records</small></article>`).join('')}</section><section style="background:white;border:1px solid #ececf2;border-radius:18px;padding:24px;margin-top:24px;overflow:auto"><h2>${moduleName === 'RMS' ? 'Recruitment activity' : 'Payroll periods'}</h2><p style="margin:12px 0;color:#788195;font-size:13px">Connected screens use the existing Hirava API.</p><table style="width:100%;border-collapse:collapse"><thead><tr><th style="text-align:left;padding:16px">Name</th><th style="text-align:left;padding:16px">Status</th></tr></thead><tbody><tr><td style="padding:20px 16px" colspan="2">No records in this layout fixture.</td></tr></tbody></table></section>` } });
  const html = renderToStaticMarkup(React.createElement(mod.exports.WorkspaceShell, { module: moduleName, name: 'Layout reviewer', role: 'admin' }, fixture));
  const css = fs.readFileSync('src/features/workspace/workspace.css','utf8') + fs.readFileSync('src/app/RMS/dashboard/dashboard.css','utf8');
  fs.writeFileSync(path.join(output, `${moduleName.toLowerCase()}.html`), `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0}a{text-decoration:none}button,input,select{font:inherit}button{border:0;background:transparent}p,h1,h2,h3{margin:0}${css}</style></head><body>${html}<script>document.querySelector('.workspace-mobile-toggle').onclick=()=>document.querySelector('.workspace-sidebar').classList.add('is-open');document.querySelector('.workspace-mobile-close').onclick=()=>document.querySelector('.workspace-sidebar').classList.remove('is-open');</script></body></html>`);
}
console.log('Rendered RMS and HRMS shared-shell fixtures.');
