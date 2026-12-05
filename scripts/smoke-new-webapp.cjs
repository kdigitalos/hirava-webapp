// Read-only local smoke checks. Do not print cookies, OAuth state or tokens.
async function main() {
  const origin = 'http://localhost:3001';
  const results = [];
  for (const pathname of ['/login?reason=session-expired', '/RMS/dashboard', '/HRMS/payroll', '/voice-interview']) {
    const response = await fetch(origin + pathname, { redirect: 'manual' });
    const location = response.headers.get('location');
    const target = location ? new URL(location, origin).pathname : null;
    const expected = pathname.startsWith('/RMS') || pathname.startsWith('/HRMS') ? [302,303,307,308] : [200];
    results.push({ path: pathname, status: response.status, redirectPath: target, passed: expected.includes(response.status) });
    await response.text();
  }
  const login = await fetch(origin + '/auth/login?returnTo=%2Fsystems', { redirect: 'manual' });
  const destination = login.headers.get('location');
  const callback = destination ? new URL(destination, origin).searchParams.get('redirect_uri') : null;
  const setCookie = login.headers.get('set-cookie') || '';
  results.push({ path: '/auth/login', status: login.status, callback, isolatedTransactionCookie: setCookie.includes('hirava_new_txn_'), passed: login.status >= 300 && login.status < 400 && callback === origin + '/api/auth/callback' && setCookie.includes('hirava_new_txn_') });
  require('node:fs').writeFileSync('test-output/runtime-smoke.json', JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results));
  if(results.some(result=>!result.passed)) process.exitCode=1;
}
main().catch(error=>{console.error(error.message);process.exitCode=1});
