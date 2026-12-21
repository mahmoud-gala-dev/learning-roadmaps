#!/usr/bin/env node
// PHP example runner (owner: the Laravel/PHP content worker).
// Executes every example in content/v3 marked "run": true with runtime "php" and compares
// the real stdout with the output the lesson promises. Same normalisation as tests/v3-examples.mjs.
//
// The PHP binary is never assumed to exist: set PHP_BIN, or let it find one of the known paths.
// With no binary it prints a skip line and exits 0, so a merge or a CI run is never blocked by a
// runtime that the machine does not have. It never reports an example as passing that did not run.
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CDIR = path.join(ROOT, 'content/v3');
const TMP = path.join(ROOT, 'build/.php-runner');
const CANDIDATES = [process.env.PHP_BIN, '/workspace/lr/php', '/workspace/php84-usr/bin/php8.4', 'php', 'php8.4', 'php8.3'].filter(Boolean);

function findPhp() {
  for (const c of CANDIDATES) {
    try {
      const v = execFileSync(c, ['-v'], { encoding: 'utf8', timeout: 10000, stdio: ['ignore', 'pipe', 'pipe'] });
      if (/^PHP \d/.test(v)) return { bin: c, version: v.split('\n')[0].trim() };
    } catch (e) { /* try the next one */ }
  }
  return null;
}

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else if (e.name.endsWith('.json')) out.push(p);
  }
  return out;
}
const norm = s => String(s).replace(/\r/g, '').split('\n').map(l => l.trimEnd()).join('\n').trim();

const php = findPhp();
if (!php) {
  console.log('php examples: skipped (no PHP binary found — set PHP_BIN to enable)');
  process.exit(0);
}

fs.mkdirSync(TMP, { recursive: true });
const file = path.join(TMP, 'example.php');
let ran = 0, passed = 0, failed = 0, skipped = 0;
const rows = [];

for (const f of walk(CDIR).sort()) {
  const L = JSON.parse(fs.readFileSync(f, 'utf8'));
  (L.examples || []).forEach((ex, i) => {
    if (!ex.run) { skipped++; return; }
    if ((ex.runtime || 'node') !== 'php') { skipped++; return; }
    ran++;
    const code = /<\?php|<\?=/.test(ex.code) ? ex.code : '<?php\n' + ex.code;
    fs.writeFileSync(file, code);
    let out;
    try {
      out = execFileSync(php.bin, [file], { encoding: 'utf8', timeout: 15000, stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (e) {
      failed++;
      rows.push({ lesson: L.id, ex: i + 1, status: 'error', got: String(e.stderr || e.message).slice(0, 400) });
      return;
    }
    out = out.split(file).join('example.php');
    if (norm(out) === norm(ex.output)) { passed++; rows.push({ lesson: L.id, ex: i + 1, status: 'pass' }); }
    else { failed++; rows.push({ lesson: L.id, ex: i + 1, status: 'mismatch', got: norm(out).slice(0, 400), want: norm(ex.output).slice(0, 400) }); }
  });
}

const report = { generatedAt: new Date().toISOString(), php: php.version, ran, passed, failed, skipped, rows };
fs.writeFileSync(path.join(ROOT, 'reports/07-code-validation-php.json'), JSON.stringify(report, null, 2));
const md = ['# PHP code example validation', '', `Generated: ${report.generatedAt}`, `Runtime: ${php.version}`, '',
  '| metric | count |', '|---|---|', `| executed | ${ran} |`, `| passed | ${passed} |`, `| failed | ${failed} |`, `| not php / not runnable | ${skipped} |`, '',
  ...rows.filter(r => r.status !== 'pass').map(r => `- **${r.status}** ${r.lesson} example ${r.ex}${r.got ? ` — got: ${r.got}` : ''}${r.want ? ` — expected: ${r.want}` : ''}`)];
fs.writeFileSync(path.join(ROOT, 'reports/07-CODE-VALIDATION-PHP.md'), md.join('\n') + '\n');

console.log(`php examples (${php.version}): ran ${ran}, passed ${passed}, failed ${failed}, not runnable ${skipped}`);
if (failed) process.exit(1);
