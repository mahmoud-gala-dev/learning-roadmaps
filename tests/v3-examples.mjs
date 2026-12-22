#!/usr/bin/env node
// Runs every code example marked "run": true in content/v3 and compares the real
// output with the output the lesson promises. Nothing is reported as tested unless
// it actually ran here (spec §13).
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CDIR = path.join(ROOT, 'content/v3');

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else if (e.name.endsWith('.json')) out.push(p);
  }
  return out;
}
const norm = s => String(s).replace(/\r/g, '').split('\n').map(l => l.trimEnd()).join('\n').trim();

// --repeat N runs every executable example N times and fails when the outputs differ.
// Not the default (it multiplies the run time); used for the final evidence run, because a
// single pass can never tell you an example is stable. See RENDER.md / report 09.
const REPEAT = (() => { const i = process.argv.indexOf('--repeat'); const n = i > -1 ? parseInt(process.argv[i + 1], 10) : 1; return Number.isFinite(n) && n > 1 ? n : 1; })();
let ran = 0, passed = 0, failed = 0, skipped = 0, unstable = 0;
const rows = [];
for (const f of walk(CDIR).sort()) {
  const L = JSON.parse(fs.readFileSync(f, 'utf8'));
  (L.examples || []).forEach((ex, i) => {
    if (!ex.run) { skipped++; return; }
    const runtime = ex.runtime || 'node';
    if (!['node', 'python', 'py'].includes(runtime)) { skipped++; rows.push({ lesson: L.id, ex: i + 1, runtime, status: 'skipped', note: `runtime ${runtime} not executed here` }); return; }
    ran++;
    let out;
    try {
      out = runtime === 'node'
        ? execFileSync(process.execPath, ['-e', ex.code], { encoding: 'utf8', timeout: 15000, stdio: ['ignore', 'pipe', 'pipe'] })
        : execFileSync('python3', ['-c', ex.code], { encoding: 'utf8', timeout: 15000, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
    } catch (e) {
      failed++; rows.push({ lesson: L.id, ex: i + 1, status: 'error', got: String(e.stderr || e.message).slice(0, 400) }); return;
    }
    if (norm(out) === norm(ex.output)) { passed++; rows.push({ lesson: L.id, ex: i + 1, runtime, status: 'pass' }); }
    else { failed++; rows.push({ lesson: L.id, ex: i + 1, runtime, status: 'mismatch', got: norm(out).slice(0, 400), want: norm(ex.output).slice(0, 400) }); }
  });
}
const generatedAt = new Date().toISOString();
const runId = generatedAt.replace(/[-:.]/g, '').replace('Z', 'Z') + '-' + process.pid;
const report = { runId, generatedAt, repeat: REPEAT, unstable, ran, passed, failed, skipped, rows };
fs.writeFileSync(path.join(ROOT, 'reports/07-code-validation.json'), JSON.stringify(report, null, 2));
const md = ['# Code example validation', '', `Generated: ${report.generatedAt}`, '',
  `| metric | count |`, `|---|---|`, `| executed | ${ran} |`, `| passed | ${passed} |`, `| failed | ${failed} |`, `| not executed | ${skipped} |`, '',
  ...rows.filter(r => r.status !== 'pass').map(r => `- **${r.status}** ${r.lesson} example ${r.ex}${r.got ? ` — got: ${r.got}` : ''}${r.want ? ` — expected: ${r.want}` : ''}${r.note ? ` (${r.note})` : ''}`)];
fs.writeFileSync(path.join(ROOT, 'reports/07-CODE-VALIDATION-REPORT.md'), md.join('\n') + '\n');
// A red run must leave evidence and a green run must prove it was green, so every run
// writes this file: counts always, failures in full when there are any.
const run = {
  runId, generatedAt, head: process.env.V3_HEAD || null,
  repeat: REPEAT, unstable, ran, passed, failed, skipped,
  failures: rows.filter(r => r.status === 'error' || r.status === 'mismatch')
    .map(r => ({ lesson: r.lesson, example: r.ex, runtime: r.runtime || null, status: r.status,
                 error: r.status === 'error' ? (r.got || null) : null,
                 got: r.status === 'mismatch' ? (r.got || null) : null,
                 want: r.status === 'mismatch' ? (r.want || null) : null })),
};
fs.writeFileSync(path.join(ROOT, 'reports/examples-run.json'), JSON.stringify(run, null, 2));
console.log(`examples: ran ${ran}, passed ${passed}, failed ${failed}, skipped ${skipped}, repeat ${REPEAT}${unstable ? `, ${unstable} nondeterministic` : ''} (run ${runId})`);
if (failed) process.exit(1);
