#!/usr/bin/env node
// Which lessons need a render pass?
//
// reports/09-website-regression.json is evidence for the text that was in the build when it was
// produced. When content is rewritten or added afterwards, that lesson's entry stops being evidence
// for what ships. This script answers "what changed since the render evidence was produced?" from
// git, so the sweep can render exactly those lessons instead of the whole build:
//
//   reports/09 verifiedWith.tree  ->  HEAD  :  lesson keys under content/v3 that changed
//
// Usage: node build/v3-render-queue.mjs [--write]
//   --write  also writes reports/render-queue.json
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
const WRITE = args.includes('--write');

const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim();

let evidence = { lessons: [], verifiedWith: {} };
try { evidence = JSON.parse(fs.readFileSync(path.join(ROOT, 'reports/09-website-regression.json'), 'utf8')); } catch {}
const rawTree = (evidence.verifiedWith && evidence.verifiedWith.tree) || '';
const base = (rawTree.match(/^[0-9a-f]{7,40}/i) || [])[0] || null;
const head = git('rev-parse', '--short', 'HEAD');
const rendered = new Set((evidence.lessons || []).filter(l => l.ok).map(l => l.ek));

function keysFromGit(range) {
  const out = git('diff', '--name-only', range, '--', 'content/v3');
  return out.split('\n').filter(Boolean)
    .map(f => f.replace(/^content\/v3\//, '').replace(/\.json$/, ''))
    .sort();
}

let changed = [];
let baseResolved = base;
if (base) {
  try { git('rev-parse', '--verify', base + '^{commit}'); changed = keysFromGit(base + '..HEAD'); }
  catch { baseResolved = null; }
}
if (!baseResolved) {
  // no usable tree in the evidence: every rendered lesson that is not the current text is unknown,
  // so treat every lesson in the build as needing a pass
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const m = /\/\*V3-DATA:BEGIN\*\/const V3=([\s\S]*?);\/\*V3-DATA:END\*\//.exec(html);
  changed = m ? Object.keys(JSON.parse(m[1])).sort() : [];
}

const changedMerged = changed.filter(k => fs.existsSync(path.join(ROOT, 'content/v3', k + '.json')));
const neverRendered = [...rendered].length ? changedMerged.filter(k => !rendered.has(k)) : changedMerged;
const rewritten = changedMerged.filter(k => rendered.has(k));

console.log(`evidence tree: ${base || '(none — every lesson treated as pending)'}`);
console.log(`HEAD: ${head}`);
console.log(`content files changed since the evidence: ${changedMerged.length}`);
console.log(`  new (never rendered): ${neverRendered.length}`);
console.log(`  rewritten (entry is now evidence for older text): ${rewritten.length}`);
if (neverRendered.length) console.log('  new: ' + neverRendered.slice(0, 10).join(', ') + (neverRendered.length > 10 ? ' …' : ''));
if (rewritten.length) console.log('  rewritten: ' + rewritten.slice(0, 10).join(', ') + (rewritten.length > 10 ? ' …' : ''));

if (WRITE) {
  const out = {
    generatedAt: new Date().toISOString(),
    evidenceTree: base,
    head,
    newLessons: neverRendered,
    rewrittenLessons: rewritten,
    renderCommand: 'node tests/v3-static.mjs --dist --only <lesson key> --conc 3   # one chunk per run, never kill a run'
  };
  fs.writeFileSync(path.join(ROOT, 'reports/render-queue.json'), JSON.stringify(out, null, 2) + '\n');
  console.log('wrote reports/render-queue.json');
}
