// بيدّي كل درس في react/node/laravel مستوى (1 مبتدئ، 2 متوسط، 3 متقدم) من محتوى الدرس
// ودوره في التعلّم — مش من مكانه الحالي. المستويات متطابقة مع سلّم باقي التقنيات.
// مابيغيّرش أي محتوى تاني: بيضيف حقل level بس.
import fs from 'node:fs';
const base = new URL('../data/', import.meta.url);
const SEC = {
  react: { 'quick-start': 1, 'installation': 1, 'setup': 1, 'react-compiler': 3, 'describing-the-ui': 1,
    'adding-interactivity': 1, 'managing-state': 2, 'escape-hatches': 2, 'react-overview': 2, 'react-hooks': 2,
    'react-components': 2, 'react-apis': 3, 'react-dom-hooks': 3, 'react-dom-components': 2, 'react-dom-apis': 3,
    'react-dom-client-apis': 2, 'react-dom-server-apis': 3, 'react-dom-static-apis': 3, 'react-compiler-configuration': 3,
    'react-compiler-directives': 3, 'compiling-libraries': 3, 'react-devtools': 3, 'eslint-plugin-react-hooks-lints': 3,
    'rules-of-react': 2, 'react-server-components': 3, 'react-server-components-directives': 3, 'legacy-react-apis': 3 },
  node: { 'about-usage': 1, 'assertion-testing': 2, 'async-context-hooks': 3, 'benchmark-runner': 3, 'buffer': 2,
    'c-addons': 3, 'child-processes-cluster': 3, 'cli-console': 1, 'crypto': 3, 'debugging-diagnostics': 3,
    'dns-domain': 2, 'environment-errors': 1, 'events': 2, 'file-system': 2, 'ffi': 3, 'globals': 1, 'http': 2,
    'inspector-internationalization': 3, 'iterable-streams-api': 3, 'modules': 2, 'net-os-path': 2,
    'performance-permissions-process': 2, 'punycode-query-strings': 2, 'readline-repl-report': 2,
    'single-executable-applications': 3, 'sqlite': 3, 'stream': 3, 'string-decoder': 2, 'test-runner': 2,
    'timers': 1, 'tls-ssl': 3, 'trace-events': 3, 'tty': 3, 'udp-datagram': 3, 'url': 2,
    'utilities-v8-vfs-vm-wasi': 3, 'web-crypto-web-streams': 3, 'worker-threads': 3, 'zlib': 3 },
  laravel: { 'prologue': 1, 'getting-started': 1, 'architecture-concepts': 2, 'the-basics': 1, 'digging-deeper': 2,
    'security': 2, 'database': 1, 'eloquent-orm': 1, 'ai': 2, 'testing': 1, 'packages': 2 }
};
const L = {
  react: { 'installation/build-a-react-app-from-scratch': 2, 'installation/add-react-to-an-existing-project': 2,
    'setup/typescript': 2, 'describing-the-ui/keeping-components-pure': 2, 'describing-the-ui/understanding-your-ui-as-a-tree': 2,
    'adding-interactivity/responding-to-events': 1, 'adding-interactivity/state-a-components-memory': 1,
    'adding-interactivity/render-and-commit': 2, 'adding-interactivity/state-as-a-snapshot': 2,
    'adding-interactivity/queueing-a-series-of-state-updates': 2, 'adding-interactivity/updating-objects-in-state': 2,
    'adding-interactivity/updating-arrays-in-state': 2, 'managing-state/extracting-state-logic-into-a-reducer': 3,
    'managing-state/scaling-up-with-reducer-and-context': 3, 'escape-hatches/referencing-values-with-refs': 2,
    'escape-hatches/manipulating-the-dom-with-refs': 2, 'escape-hatches/synchronizing-with-effects': 2,
    'escape-hatches/you-might-not-need-an-effect': 3, 'escape-hatches/lifecycle-of-reactive-effects': 3,
    'escape-hatches/separating-events-from-effects': 3, 'escape-hatches/removing-effect-dependencies': 3,
    'escape-hatches/reusing-logic-with-custom-hooks': 2,
    'react-hooks/usestate': 1, 'react-hooks/useref': 1, 'react-hooks/useactionstate': 3, 'react-hooks/useoptimistic': 3, 'react-hooks/usetransition': 3, 'react-hooks/usedeferredvalue': 3, 'react-hooks/usesyncexternalstore': 3, 'react-hooks/useinsertioneffect': 3, 'react-hooks/uselayouteffect': 3, 'react-hooks/useimperativehandle': 3, 'react-hooks/useeffectevent': 3, 'react-hooks/usedebugvalue': 3, 'react-hooks/usecontext': 2, 'react-hooks/useeffect': 2,
    'react-hooks/usememo': 2, 'react-hooks/usecallback': 2, 'react-hooks/usereducer': 2, 'react-hooks/useid': 2,
    'react-components/fragment': 2, 'react-components/strictmode': 2,
    'react-apis/createcontext': 2, 'react-apis/lazy': 2, 'react-apis/memo': 2,
    'react-dom-components/meta': 3, 'react-dom-components/script': 3, 'react-dom-components/style': 3,
    'react-dom-client-apis/createroot': 2, 'react-dom-client-apis/hydrateroot': 3,
    'eslint-plugin-react-hooks-lints/rules-of-hooks': 2, 'eslint-plugin-react-hooks-lints/exhaustive-deps': 3 },
  node: { 'modules/cjs-basics': 1, 'modules/esm-basics': 1, 'stream/stream-types': 2,
    'performance-permissions-process/process-argv-env': 1, 'performance-permissions-process/process-events': 2,
    'performance-permissions-process/process-signals': 2, 'performance-permissions-process/perf-hooks': 3,
    'performance-permissions-process/permissions': 3, 'http/http2': 3, 'http/https': 3,
    'buffer/buffer-create': 1, 'buffer/buffer-read-write': 2, 'buffer/buffer-convert': 2, 'buffer/buffer-pool': 3,
    'file-system/fs-promises': 2, 'file-system/fs-sync': 2, 'file-system/fs-streams': 3, 'file-system/fs-watch': 3,
    'test-runner/test-mocking': 3, 'cli-console/console-timers': 2, 'dns-domain/domain': 3,
    'net-os-path/os': 1, 'net-os-path/path-join-resolve': 1, 'net-os-path/path-parse-format': 1,
    'readline-repl-report/repl': 1, 'readline-repl-report/diagnostic-report': 3,
    'utilities-v8-vfs-vm-wasi/util-format': 2, 'utilities-v8-vfs-vm-wasi/util-promisify': 2,
    'punycode-query-strings/punycode': 3, 'punycode-query-strings/querystring': 2,
    'crypto/random': 2, 'string-decoder/string-decoder': 2, 'timers/timers-basics': 1, 'timers/timers-promises': 1,
    'url/url-class': 2, 'url/urlsearchparams': 2, 'assertion-testing/assert-basics': 2, 'assertion-testing/assert-errors': 2,
    'test-runner/test-basics': 2, 'test-runner/test-assertions': 2, 'dns-domain/dns-lookup': 2, 'dns-domain/dns-promises': 2,
    'http/http-server': 2, 'http/http-client': 2, 'http/http-headers': 2, 'http/http-agents': 2,
    'events/event-emitter': 2, 'events/emitter-once': 2, 'net-os-path/net-server': 2, 'net-os-path/net-socket': 2,
    'cli-console/cli-flags': 1, 'cli-console/console-basics': 1, 'environment-errors/environment-variables': 1,
    'environment-errors/error-classes': 1, 'environment-errors/error-handling': 1, 'about-usage/about-this-documentation': 1,
    'about-usage/usage-and-example': 1, 'globals/globals': 1, 'readline-repl-report/readline': 2 },
  laravel: { 'prologue/release-notes': 2, 'prologue/upgrade-guide': 2, 'prologue/contribution-guide': 2, 'prologue/changelog': 2,
    'getting-started/deployment': 2, 'the-basics/middleware': 2, 'the-basics/asset-bundling-vite': 2,
    'the-basics/http-session': 2, 'digging-deeper/artisan-console': 1, 'digging-deeper/helpers': 1,
    'digging-deeper/localization': 1, 'digging-deeper/strings': 1, 'digging-deeper/broadcasting': 3,
    'digging-deeper/concurrency': 3, 'digging-deeper/context': 3, 'digging-deeper/contracts': 3,
    'digging-deeper/package-development': 3, 'security/encryption': 3, 'database/database-query-builder-advanced': 2,
    'database/redis': 2, 'database/mongodb': 3, 'eloquent-orm/eloquent-getting-started': 1, 'eloquent-orm/eloquent-factories': 1,
    'ai/laravel-boost': 2, 'ai/ai-getting-started': 2, 'testing/testing-getting-started': 1,
    'packages/sail': 2, 'packages/homestead': 2, 'packages/valet': 2, 'packages/pint': 2, 'packages/prompts': 2, 'packages/mix': 2 }
};
const stats = {};
for (const t of Object.keys(SEC)) {
  const f = new URL(t + '.json', base);
  const raw = fs.readFileSync(f, 'utf8');
  const mod = JSON.parse(raw);
  const dist = { 1: 0, 2: 0, 3: 0 };
  const unknown = [];
  for (const s of mod.sections) {
    const baseLv = SEC[t][s.id];
    if (!baseLv) unknown.push('section:' + s.id);
    for (const l of s.lessons) {
      const key = s.id + '/' + l.id.split('/').pop();
      const lv = L[t][key] || L[t][l.id] || baseLv;
      if (!lv) throw new Error('no level for ' + l.id);
      const next = {};
      for (const k of Object.keys(l)) { if (k === 'level') continue; next[k] = l[k]; if (k === 'minutes') next.level = lv; }
      if (!next.level) next.level = lv;
      Object.keys(l).forEach(k => delete l[k]);
      Object.assign(l, next);
      dist[lv]++;
    }
  }
  const trailing = raw.endsWith('\n') ? '\n' : '';
  fs.writeFileSync(f, JSON.stringify(mod, null, 1) + trailing);
  stats[t] = { dist, unknown };
  console.log(t, 'levels', dist, unknown.length ? 'UNKNOWN ' + unknown.join(',') : 'ok');
}
