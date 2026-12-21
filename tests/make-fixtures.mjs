// Build the render-checker fixtures from REAL Chrome dumps.
//
// Why this exists: the first version of the checker was tested against hand-written fragments that
// used the same wrong id shape as the checker itself, so the fixture agreed with the bug and the
// test passed while every real page failed. These fixtures are dumps of the served build, with
// <script>/<style> removed (the judge removes them too), plus three mutations of a real dump so the
// negative cases come from real markup instead of from someone's idea of what broken markup is.
//
// Usage: node tests/make-fixtures.mjs        (needs dist-qa/ built: node build/v3-split.mjs)
import fs from 'fs';
import path from 'path';
import os from 'os';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { createServer } from 'http';

const run = promisify(execFile);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const QA = path.join(ROOT, 'dist-qa');
const OUT = path.join(ROOT, 'tests/fixtures');
if (!fs.existsSync(path.join(QA, 'index.html'))) {
  console.error('dist-qa/index.html missing — run node build/v3-split.mjs first');
  process.exit(1);
}
fs.mkdirSync(OUT, { recursive: true });

const types = { '.html': 'text/html', '.json': 'application/json', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]);
  const file = path.join(QA, rel === '/' ? 'index.html' : rel);
  if (!file.startsWith(QA) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const port = server.address().port;

async function dump(frag) {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'fx-'));
  const r = await run('google-chrome', ['--headless=new','--disable-gpu','--no-sandbox','--user-data-dir='+prof,'--virtual-time-budget=6000','--dump-dom',`http://127.0.0.1:${port}/index.html#${frag}`], {encoding:'utf8', timeout:90000, maxBuffer: 256*1024*1024});
  return r.stdout.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '');
}

// the lesson the fixtures judge, and a different lesson for the wrong-card case
const EK = 'php_roadmap/php_intro/php_history';
const OTHER_FRAG = 'nodejs_roadmap/L3';
const NO_CONTENT_FRAG = 'wordpress_plugins_roadmap/L117'; // last lesson of the path, no V3 content yet

const rendered = await dump('php_roadmap/L1');
const other = await dump(OTHER_FRAG);
const empty = await dump(NO_CONTENT_FRAG);
server.close();

const write = (name, s) => { fs.writeFileSync(path.join(OUT, name), s); console.log(name, s.length, 'bytes'); };
write('real-render-card.html', rendered);
write('real-other-lesson.html', other);
write('real-no-card.html', empty);

// mutation 1: drop one section from the real card (a card that rendered 17 of 18)
const cardStart = rendered.indexOf('class="lcard c-long v3card"');
const quizAt = rendered.indexOf('<section class="lsec v3sec c-quiz"', cardStart);
const quizEnd = quizAt < 0 ? -1 : rendered.indexOf('</section>', quizAt) + '</section>'.length;
if (quizAt < 0) throw new Error('could not find the quiz section in the real dump');
write('real-17-sections.html', rendered.slice(0, quizAt) + rendered.slice(quizEnd));

// mutation 2/3: undefined leaking into prose, and the same word inside a code block
const firstP = rendered.indexOf('<p>', cardStart);
if (firstP < 0) throw new Error('could not find a <p> in the real card');
write('real-undefined-prose.html', rendered.slice(0, firstP) + '<p>undefined</p>' + rendered.slice(firstP));
write('real-undefined-in-pre.html', rendered.slice(0, firstP) + '<pre>undefined</pre>' + rendered.slice(firstP));

fs.writeFileSync(path.join(OUT, 'keys.json'), JSON.stringify({ ek: EK, otherEk: 'nodejs_roadmap/web_basics/http_https', noContentEk: 'wordpress_plugins_roadmap/optimization/lazy_loading' }, null, 2));
console.log('fixtures written to tests/fixtures');
