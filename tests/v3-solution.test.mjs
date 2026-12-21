// A solution must render as what it is.
//
// The 4th exercise in most Node lessons is a project task ("قِس الزمن قبل وبعد نقل الحساب لخيط",
// "أنشئ sum.test.js وشغل npx jest"). It used to be printed inside a code frame, which makes a correct
// answer look broken. v3sol() now splits a solution into runs of code and runs of prose.
//
// This test runs the SHIPPED v3lineCode()/v3sol() out of the built page with v3code/v3ps stubbed to
// record what would be emitted, and asserts:
//   - prose-only text produces prose, never a code block
//   - code-only text produces code, never a paragraph
//   - a mixed solution keeps both parts, in order, with nothing dropped
//   - over every merged lesson: a prose-only exercise solution emits no code block at all
// No browser, so it is safe where Chrome is off limits; the pixel check stays with the render sweep.
import fs from 'fs';

const html = fs.readFileSync(new URL('../dist-qa/index.html', import.meta.url).pathname, 'utf8');

const from = html.indexOf('function v3lineCode(');
const to = html.indexOf('function v3Card(');
if (from < 0 || to < 0) throw new Error('v3lineCode/v3sol not found in the built page');
const src = html.slice(from, to);

function makeSolver() {
  const blocks = [];
  const v3code = (code, lang, label) => { blocks.push({ kind: 'code', text: String(code) }); return '<CODE/>'; };
  const v3ps = (text) => { blocks.push({ kind: 'prose', text: String(text) }); return '<PROSE/>'; };
  const build = new Function('v3code', 'v3ps', src + '\nreturn {v3lineCode, v3sol};');
  const api = build(v3code, v3ps);
  return { api, blocks };
}

let bad = 0;
const check = (name, cond, detail) => {
  if (!cond) bad++;
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}${cond ? '' : ' -> ' + detail}`);
};

// 1. prose only
{
  const { api, blocks } = makeSolver();
  api.v3sol('قِس الزمن قبل وبعد نقل الحساب لخيط، وقارن النتيجتين.');
  check('a prose solution renders as prose', blocks.length === 1 && blocks[0].kind === 'prose', JSON.stringify(blocks));
}
// 2. code only
{
  const { api, blocks } = makeSolver();
  api.v3sol("const { Worker } = require('node:worker_threads');\nconst w = new Worker(__filename);\nconsole.log(w.threadId);");
  check('a code solution renders as code', blocks.length === 1 && blocks[0].kind === 'code', JSON.stringify(blocks));
}
// 3. mixed
{
  const { api, blocks } = makeSolver();
  const mixed = 'افصل الحساب في خيط منفصل:\n\nconst w = new Worker("./calc.js");\nw.postMessage(42);\n\nقِس الزمن قبل وبعد، واكتب الفرق.';
  api.v3sol(mixed);
  const kinds = blocks.map(b => b.kind).join(',');
  const proseText = blocks.filter(b => b.kind === 'prose').map(b => b.text).join(' ');
  const codeText = blocks.filter(b => b.kind === 'code').map(b => b.text).join('\n');
  check('a mixed solution keeps both parts', kinds.includes('prose') && kinds.includes('code'), kinds);
  check('the prose half is not lost', proseText.includes('افصل الحساب') && proseText.includes('قِس الزمن'), proseText);
  check('the code half is not lost', codeText.includes('new Worker') && codeText.includes('postMessage'), codeText);
}
// 4. every merged lesson: a prose-only solution must emit no code block
{
  // the split build keeps the lesson data in v3-data/<roadmap>.json, not inline
  const dataDir = new URL('../dist-qa/v3-data/', import.meta.url).pathname;
  const V3 = {};
  for (const f of fs.readdirSync(dataDir)) {
    if (!f.endsWith('.json') || f === 'index.json' || f === 'search.json') continue;
    Object.assign(V3, JSON.parse(fs.readFileSync(dataDir + f, 'utf8')));
  }
  const ARABIC = /[\u0600-\u06FF]/;
  const CODELIKE = /[;{}$=<>()]|->|=>|\/\/|#\s*\w|\bfunction\b|\bclass\b/;
  // "clearly prose" decided line by line, independently of the shipped classifier: every non-empty
  // line carries Arabic and no code punctuation at all. A mixed solution (a command line plus an
  // Arabic note) is not in this set, and it is allowed to emit a code block for the command.
  const clearlyProse = (t) => t.split('\n').filter(l => l.trim()).every(l =>
    ARABIC.test(l) && !CODELIKE.test(l) &&
    !/^(npm|npx|pnpm|yarn|git|cd|node|curl|docker|php|composer|pip|python|sudo|mkdir|rm|cp|mv|ls|cat|echo|wc|grep|find|sed|awk|chmod|systemctl|pm2|redis-cli|psql|mysql|ssh|scp|make)\b/.test(l.trim()));
  let proseSolutions = 0, leaked = [];
  for (const L of Object.values(V3)) {
    for (const e of L.exercises || []) {
      const t = String(e.solution || '');
      if (!t.trim() || !clearlyProse(t)) continue;
      proseSolutions++;
      const { api, blocks } = makeSolver();
      api.v3sol(t);
      if (blocks.some(b => b.kind === 'code')) leaked.push(L.id + ': ' + JSON.stringify(t).slice(0, 80));
    }
  }
  console.log(`     (lessons in build: ${Object.keys(V3).length})`);
  check(`clearly-prose solutions render as prose (${proseSolutions} checked)`, proseSolutions > 0 && leaked.length === 0, `checked ${proseSolutions}, leaked ${leaked.slice(0, 5).join(' | ')}`);
}

console.log(`\n${5 - bad}/5 cases behave as intended`);
process.exit(bad ? 1 : 0);
