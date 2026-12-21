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

const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 512 * 1024 * 1024 }).trim();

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

/* A content diff is not the only thing that makes evidence stale: if the renderer changed, every
   card it draws can differ while every content file stays byte-identical. Compare the renderer block
   between the evidence tree and HEAD and, when it changed, say so and treat every lesson as needing
   a pass. */
function rendererBlock(rev) {
  try {
    const html = git('show', rev + ':index.html');
    const m = /\/\*V3-RENDER:BEGIN\*\/[\s\S]*?\/\*V3-RENDER:END\*\//.exec(html);
    if (!m) return null;
    return require_hash(m[0]);
  } catch { return null; }
}
function require_hash(str) {
  // small, dependency-free hash: enough to tell "same renderer" from "different renderer"
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
  return (h >>> 0).toString(16) + ':' + str.length;
}
const rendererNow = rendererBlock('HEAD');
const rendererThen = base ? rendererBlock(base) : null;
const rendererChanged = !!(rendererThen && rendererNow && rendererThen !== rendererNow);

const changedMerged = changed.filter(k => fs.existsSync(path.join(ROOT, 'content/v3', k + '.json')));
const neverRendered = [...rendered].length ? changedMerged.filter(k => !rendered.has(k)) : changedMerged;
if (rendererChanged) {
  // every card the renderer draws may have changed: the whole build needs a pass
  const html2 = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const m2 = /\/\*V3-DATA:BEGIN\*\/const V3=([\s\S]*?);\/\*V3-DATA:END\*\//.exec(html2);
  if (m2) changed = Object.keys(JSON.parse(m2[1])).sort();
}
const changedMerged2 = changed.filter(k => fs.existsSync(path.join(ROOT, 'content/v3', k + '.json')));
const neverRendered2 = [...rendered].length ? changedMerged2.filter(k => !rendered.has(k)) : changedMerged2;
const rewritten = changedMerged2.filter(k => rendered.has(k));

console.log(`evidence tree: ${base || '(none — every lesson treated as pending)'}`);
console.log(`HEAD: ${head}`);
console.log(`content files changed since the evidence: ${changedMerged2.length}`);
console.log(`renderer changed since the evidence: ${rendererChanged ? 'YES — every lesson needs a pass' : 'no'}`);
console.log(`  new (never rendered): ${neverRendered2.length}`);
console.log(`  rewritten (entry is now evidence for older text): ${rewritten.length}`);
if (neverRendered2.length) console.log('  new: ' + neverRendered.slice(0, 10).join(', ') + (neverRendered.length > 10 ? ' …' : ''));
if (rewritten.length) console.log('  rewritten: ' + rewritten.slice(0, 10).join(', ') + (rewritten.length > 10 ? ' …' : ''));

if (WRITE) {
  const out = {
    generatedAt: new Date().toISOString(),
    evidenceTree: base,
    rendererChanged,
    head,
    newLessons: neverRendered2,
    rewrittenLessons: rewritten,
    renderCommand: 'node tests/v3-static.mjs --dist --only <lesson key> --conc 3   # one chunk per run, never kill a run'
  };
  fs.writeFileSync(path.join(ROOT, 'reports/render-queue.json'), JSON.stringify(out, null, 2) + '\n');
  console.log('wrote reports/render-queue.json');
}
