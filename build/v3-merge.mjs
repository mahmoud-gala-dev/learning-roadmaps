#!/usr/bin/env node
// V3 content merge: every JSON under content/v3  ->  const V3={...} inside index.html
// Idempotent: replaces everything between the V3-DATA:BEGIN and V3-DATA:END markers.
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CDIR = path.join(ROOT, 'content/v3');
const HTML = path.join(ROOT, 'index.html');

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith('.json')) out.push(p);
  }
  return out;
}

const files = walk(CDIR).sort();
const lessons = {};
const per = {};
const errors = [];
for (const f of files) {
  let obj;
  try { obj = JSON.parse(fs.readFileSync(f, 'utf8')); }
  catch (e) { errors.push(`${path.relative(ROOT, f)}: invalid JSON (${e.message})`); continue; }
  const rel = path.relative(CDIR, f).replace(/\\/g, '/');
  const key = obj.id;
  if (!key) { errors.push(`${rel}: missing "id"`); continue; }
  const expect = rel.replace(/\.json$/, '');
  if (expect !== key) errors.push(`${rel}: id "${key}" does not match its path "${expect}"`);
  if (lessons[key]) { errors.push(`${rel}: duplicate lesson key ${key}`); continue; }
  const txt = JSON.stringify(obj);
  if (/<!--/.test(txt)) errors.push(`${rel}: contains an HTML comment opener`);
  lessons[key] = obj;
  const rid = key.split('/')[0];
  per[rid] = (per[rid] || 0) + 1;
}

if (errors.length) {
  console.error('MERGE ABORTED — content errors:');
  errors.forEach(e => console.error('  - ' + e));
  process.exit(1);
}

let html = fs.readFileSync(HTML, 'utf8');
const BEGIN = '/*V3-DATA:BEGIN*/', END = '/*V3-DATA:END*/';
const re = new RegExp(BEGIN.replace(/[*/]/g, m => '\\' + m) + '[\\s\\S]*?' + END.replace(/[*/]/g, m => '\\' + m));
if (!re.test(html)) { console.error('markers V3-DATA:BEGIN / V3-DATA:END not found in index.html'); process.exit(1); }
// escape </script inside the inline script block; JSON allows the escaped solidus
const payload = JSON.stringify(lessons).replace(/<\/script/gi, '<\\/script');
html = html.replace(re, () => BEGIN + 'const V3=' + payload + ';' + END);
fs.writeFileSync(HTML, html);

const manifest = { generatedAt: new Date().toISOString(), total: Object.keys(lessons).length, perRoadmap: per, files: files.length };
fs.writeFileSync(path.join(ROOT, 'build/v3-manifest.json'), JSON.stringify(manifest, null, 2));
console.log(`merged ${manifest.total} V3 lessons from ${files.length} files into index.html`);
console.log(JSON.stringify(per, null, 2));
