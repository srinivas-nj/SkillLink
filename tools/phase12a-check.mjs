// SkillLink Phase 12A: non-destructive local checks. Node 18+; no dependencies.
import { readdirSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const base = 'http://localhost:5000';
const results = [];
function report(name, ok, detail = '') {
  results.push(ok);
  console.log(`${ok ? 'PASS' : 'FAIL'} | ${name}${detail ? ' | ' + detail : ''}`);
}
function walk(dir) {
  return readdirSync(dir, {withFileTypes:true}).flatMap(e => {
    if (e.isSymbolicLink() || /^(node_modules|\.git|dist|build|coverage|uploads|\.vite)$/i.test(e.name) || /backup/i.test(e.name)) return [];
    const path = join(dir,e.name);
    return e.isDirectory() ? walk(path) : [path];
  });
}
console.log('SkillLink Phase 12A | Local security smoke test\n');
if (!existsSync(join(root,'backend','server.js'))) {
  console.error('Extract the ZIP into the SkillLink project root first.');
  process.exit(1);
}
const files = walk(join(root,'backend')).filter(p => /\.(js|cjs|mjs)$/.test(p));
const invalid = files.filter(p => spawnSync(process.execPath,['--check',p],{encoding:'utf8',timeout:15000}).status !== 0);
report('Backend JavaScript syntax', files.length > 0 && invalid.length === 0, `${files.length} files checked`);
for (const p of invalid) console.log('  Syntax error: ' + p);
async function check(name, path, expected, options = {}, extra = () => true) {
  try {
    const res = await fetch(base + path, {redirect:'manual',signal:AbortSignal.timeout(7000),...options});
    let valid = expected.includes(res.status);
    if (valid) valid = await extra(res);
    report(name,valid,`HTTP ${res.status}; expected ${expected.join('/')}`);
  } catch (e) { report(name,false,`Request failed (${e.name}). Check backend terminal.`); }
}
await check('Backend and MongoDB health','/api/health',[200],{},async r=>{const x=await r.json();return x.success===true && x.database==='Connected';});
if (!results.at(-1)) {
  console.log('\nStart backend with npm run dev, then run this script again. Remaining HTTP checks skipped.');
  process.exit(1);
}
for (const path of ['/api/auth/me','/api/professionals','/api/bookings','/api/messages/conversations','/api/notifications','/api/requests','/api/requests/jobs','/api/payments','/api/reviews/mine','/api/ai/conversations','/api/auth/professional-tools/settings','/api/auth/professional-tools/tickets','/api/admin/me','/api/admin/overview','/api/admin/users?role=customer','/api/admin/requests','/api/admin/bookings','/api/admin/payments','/api/admin/reviews','/api/admin/tickets','/api/admin/ai-monitoring','/api/admin/settings']) {
  await check('Anonymous access blocked: '+path,path,[401]);
}
await check('Invalid customer JWT blocked','/api/auth/me',[401],{headers:{Cookie:'skilllink_token=invalid-test-token'}});
await check('Invalid admin session blocked','/api/admin/me',[401],{headers:{Cookie:'skilllink_admin='+ '0'.repeat(64)}});
await check('Foreign origin admin write rejected','/api/admin/login',[403],{method:'POST',headers:{Origin:'https://invalid.example','Content-Type':'application/json'},body:'{}'});
await check('Foreign origin AI write rejected','/api/ai/chat',[403],{method:'POST',headers:{Origin:'https://invalid.example','Content-Type':'application/json'},body:'{}'});
await check('Foreign origin CORS not allowed','/api/auth/me',[401],{headers:{Origin:'https://invalid.example'}},r=>!['*','https://invalid.example'].includes(r.headers.get('access-control-allow-origin')));
await check('Unknown endpoint returns 404','/api/phase12a-nonexistent',[404]);
const count = results.filter(Boolean).length;
console.log(`\nResult: ${count}/${results.length} automated checks passed.`);
console.log('No accounts, bookings, payments, or application files modified.');
console.log('Authenticated access, session replay, payment verification and socket tests still require separate validation.');
process.exitCode = count === results.length ? 0 : 1;
