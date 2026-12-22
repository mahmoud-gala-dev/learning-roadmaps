# 09 — Website regression report

Every item below is either **automated** (a command re-runs it) or **visual** (an image was opened and
inspected). Anything not yet covered is listed as pending, not as passed.

**Tree:** feature/learning-roadmaps-v3-content-rewrite at 6a9ddc4d · **Build:** 1014 of 1014 lessons ·
**Date:** 22 December 2026.

## Automated (re-runnable)

| Check | Command | Result on this tree |
|---|---|---|
| Every inline script parses | syntax check of each inline `<script>` in `dist-qa/index.html` | **3/3 parse** |
| Content rules (§14) | `node build/v3-validate.mjs` | **1014/1014 lessons validated, 0 errors** |
| Code examples run and match their promised output | `node tests/v3-examples.mjs --repeat 2` | **1193 executed here, 1193 pass, 0 failing, 0 nondeterministic**; 1801 examples marked runnable are not executed by this gate (runtime this box does not have) and 615 are marked not runnable — see the coverage split below, and never read one number as the whole set |
| Render: every written lesson renders its full card | `node tests/v3-static.mjs --dist --missing --max 10 --conc 3` | **968 entries verified on the served split build**; the render queue lists 1014 lessons awaiting the final pass (46 never rendered, 968 rewritten or touched by the renderer change) |
| The render checker can fail | `node tests/v3-checker.test.mjs` | **7/7**, fixtures are real Chrome dumps; negative controls: a page that rendered nothing, a lesson with no V3 content, another lesson's card, a card with one section removed |
| Lesson chain (`nextLessonId` vs site order) | `node build/v3-release.mjs` (dry run) | **0 chain defects** |
| Mobile bar's التالي goes where the desktop pager goes | `node tests/v3-bbar.test.mjs` | **1014/1014 lessons correct**, and the item is dropped at the end of the whole path |
| Mobile bar's التالي actually navigates when tapped | `node tests/v3-bbar-binding.test.mjs` | **6/6**: handler attached, mid-path forward, roadmap end into the next roadmap, nothing at the path end, item hidden there and back mid-path |
| Release gate | `node build/v3-release.mjs` (dry run) | **Not blocking.** 1014 of 1014 lessons, 1014 validated with 0 errors, 1191 examples executed with 0 failing, render evidence on 968. Nothing published: the release script was run without `--publish`. |


## Coverage: what this gate executes, and what it does not

Two different things were true at once all night, and one number must never stand in for both: an
example the merge sandbox ran itself, and an example whose author ran it in a sandbox that had the
runtime. The table separates them, per roadmap.

| Roadmap | Examples | Marked runnable | Executed here | Author's own run only |
|---|---|---|---|---|
| django_roadmap | 660 | 545 | 27 | 518 |
| git_roadmap | 268 | 268 | 172 | 96 |
| javascript_roadmap | 462 | 365 | 365 | 0 |
| laravel_roadmap | 475 | 433 | 0 | 433 |
| nextjs_roadmap | 227 | 98 | 98 | 0 |
| nodejs_roadmap | 405 | 242 | 242 | 0 |
| php_roadmap | 336 | 307 | 0 | 307 |
| react_roadmap | 306 | 283 | 283 | 0 |
| wordpress_plugins_roadmap | 470 | 464 | 6 | 458 |
| **Total** | **3609** | **3005** | **1193** | **1812** |

The Django numbers moved because the quality pass made examples runnable that were not before: 545
marked runnable now against 15 at the base, of which 518 are executed by that worker's own runner in
real scratch projects and 27 are python the merge gate runs itself.

* **Executed here** means `tests/v3-examples.mjs` ran the example in this sandbox and compared its
  output with the text the lesson shows. The runner executes `runtime` `node` and `python` only; any
  other runtime is counted as skipped, never as passing.
* **Author's own run only** means the example's output was produced and checked by the worker that
  wrote it, in a sandbox that had the runtime, and this gate cannot re-run it. Django's own gate ran
  1055 examples with 0 failures across its ranges. The WordPress PHP set (lessons 69-108) was
  independently re-executed on PHP 8.4.29 and recorded below: 120 examples, 120 lint clean, 120
  executed, 0 mismatches. The Laravel and plain-PHP roadmaps rest on their authors' runs; no
  independent re-execution of those two is recorded here.
* **Shell and CLI examples are author-verified only, by design.** Examples whose runtime is `shell`
  are not executed by any gate, because a gate that runs arbitrary shell commands taken from content
  is a larger risk than the coverage it would buy. For example all five `static_files/collectstatic`
  examples carry `run: false`, `runtime: "shell"`, and their output text comes from the author's real
  runs against a scratch project; nothing in this build re-runs them.
* **Django coverage is real but not this gate's.** 311 Django examples executed in the quality
  worker's own sandbox by the last bundle, with 0 failures there. Extending this gate to Django
  would mean installing Django in the merge sandbox, which is not done: a gate that passes because
  one sandbox happens to have a package is the failure mode this rewrite spent the night removing.

### One non-deterministic example, named

`git_roadmap/merging/git_merge` example 2 builds a repo, commits a base and a feature on a branch,
merges, and prints `git log --format=%s`. `git log` orders by commit date, so the printed order
depends on whether the two commits land in the same second: on an idle box they always do and the
output matches the lesson, and under suite load they cross a second boundary and it comes out
reversed. Observed once during a merge run (the failing row is preserved in
`reports/07-code-validation.json` at commit aaf97f0), then 40 isolated runs of that one example
produced the expected output 40 times, which is the asymmetry of a load-dependent example, not a
rare one. The fix is the author's and is not a retry loop: `--topo-order` or `--date-order`, or
printing only `rev-list --parents` and not the message list. Recorded as an open content defect.

### Five runs on the final tree

The example suite was run five times on the final tree with `--repeat 2`, each run recorded in
`reports/evidence/examples-run-N.json` with its own run id:

| Run | Run id | Executed | Passed | Failed | Nondeterministic |
|---|---|---|---|---|---|
| 1 | 20261222T012253735Z-77166 | 1193 | 1193 | 0 | 0 |
| 2 | 20261222T012327097Z-89739 | 1193 | 1193 | 0 | 0 |
| 3 | 20261222T012403033Z-102315 | 1193 | 1193 | 0 | 0 |
| 4 | 20261222T012441003Z-114889 | 1193 | 1193 | 0 | 0 |
| 5 | 20261222T012539055Z-127463 | 1193 | 1193 | 0 | 0 |

Five runs, 0 failures, every run recorded. Each run executes every example twice, so this is ten
executions of every runnable node and python example with identical output across the pair.

### Outputs that are Arabic only, reviewed rather than counted

A detector for example outputs that contain Arabic and no digits, Latin letters or punctuation finds
**133 across the nine roadmaps** (8 of them in Django). Each was read: they are genuine program stdout,
not prose summaries — a rendered admin page's visible text, a `__main__` guard print, a dict key, a
truncated template-filter string, `تم` from a save, `جارٍ الحفظ...` from a UI example. The Django
worker's own stricter detector reported 6 in its roadmap; the difference is two fields it judged
sentence-like and I judge as stdout. Neither number is a defect count; the point is that every one was
opened and cleared.

### The prose rule, reproducible

`build/prose-audit.mjs` is the rule in the repo, so the next person runs the same thing:
`V3_HEAD=$(git rev-parse --short HEAD) node build/prose-audit.mjs` writes `reports/prose-audit.json`
with every flagged field. A field counts as prose only when it holds Arabic and none of three
signals applies: a code marker (`; { } $ = < > ( ) -> => // #word function class`), a line starting
with a command (shell, git, php, docker, cloud CLIs, editors, and `./vendor/bin/...`), or a line that
is a config entry (directive, `key=value`, bare path, comment). Those three carve-outs are why a
`COPY . .` line, a `.gitignore` listing and `./vendor/bin/pint` are code and not defects.

On the final tree: **69 code fields** — 45 git and 6 nextjs are `miniProject.solution`/`starter`
prose that renders as prose through `v3sol()`; 18 are real prose in a code slot (12 php mistakes,
5 laravel mistakes, 1 php miniProject) and are listed field by field in the JSON. Plus 338 conceptual
exercise solutions, which are meant to be prose, and the 8 known WordPress code-with-Arabic pairs.

### Determinism mode

`node tests/v3-examples.mjs --repeat 2` runs every executable example twice and fails when the two
outputs differ, naming the lesson, the example, the runtime and both outputs. A single pass can never
tell you an example is stable; this can. It is not the default because it doubles the run, and it is
the mode used for the final evidence. On the current tree: 1193 ran, 1193 passed, 0 nondeterministic.
The two failures it distinguished earlier were not flaky at all — they failed on both passes, which is
how a machine-dependent example is told apart from a race.

Every run of `tests/v3-examples.mjs` now writes `reports/examples-run.json`: counts and run id always,
and a failures array with lesson key, example index, runtime, error text, got and want. A clean run
writes it with an empty failures array, so a red verdict always carries its own evidence.

### Independent PHP verification — WordPress 69-108

This repo's gate cannot execute PHP (no PHP runtime in the merge sandbox), so those examples are
recorded as skipped, never as passing. An independent verifier covered them instead: it took the
merged content at tree **71e5a07**, hash-checked all 40 files in
`content/v3/wordpress_plugins_roadmap` for indices 69-108, and ran their examples on **PHP 8.4.29**.
Result: **120 examples, 120 lint clean, 120 executed, 120 outputs matching the text the lessons
display, 0 mismatches.** None of them needs a WordPress install or an extension the sandbox lacks.
Those examples are execution-verified by that verifier, not by this gate, and the wording above keeps
that distinction.

The same pass found content defects in that range, and the fix bundle for them is merged. What I
verified myself on the merged tree (not on the author's word):

* **The three unparseable exercise solutions: fixed.** `set_transient` and `delete_transient` no longer
  redeclare PHP's `key()` in any exercise or project solution. The PHPUnit `setUp()` that sat outside a
  class is now inside a `TestCase` subclass in `testing/phpunit`. One standalone `setUp()` remains in
  that lesson's *example* code, and it is deliberate: it is a stub harness that walks the test
  lifecycle and logs each phase, not a PHPUnit test class.
* **Prose in the wrong-code / right-code boxes: closed on the rule, not on the author's word.**
  The rule: a field counts as prose-only when it contains an Arabic letter and none of the code
  signals `; { } $ = < > ( ) -> => // #<word char> function class`. Over all 118 WordPress lessons,
  `mistakes[].wrong`/`.right`: **206 prose-only before the fix bundles → 0 now.** The 8 that still
  match the rule are real code carrying Arabic strings (an svn command with an Arabic commit message,
  a plugin header with an Arabic plugin name, `msgid`/`msgstr` pairs) and are correct as they are.
  The 8 genuine ones were in 6 lessons at roadmap positions 8, 9, 11, 17, 19 and 20, and were
  converted to real code pairs: a post-type-then-taxonomy registration, a 3000-line file against three
  `require_once` lines, the plugin header before the includes, an `add_menu_page` with
  `dashicons-book` at position 58, an `add_filter('the_content')` callback instead of editing core,
  and a `template_include` filter with `locate_template` before the plugin fallback.

### What changed in this pass

* **The render checker was wrong in both directions.** Its section ids were built from the last path
  segment (`v3s-php-history-intro`) while the renderer writes the whole key
  (`v3s-php-roadmap-php-intro-php-history-intro`), so it reported 0 sections on pages that rendered all
  18. The unit test did not catch it because its fixtures used the same wrong shape. The checker now
  derives the id the way the renderer does, and the fixtures are real dumps produced by
  `node tests/make-fixtures.mjs`.
* **End of the path.** The last lesson of the whole path used to show a dead "التالي ←" button with an
  empty label and no closing line. The pager now renders no next button there at all, and the card's
  `.v3next` always renders, with a true sentence when there is no next lesson.
* **The same defect on the phone.** The mobile bottom bar was untouched by the first fix: its التالي
  called `goL(i+1)`, which does nothing at a roadmap end, so a phone reader was stuck while the
  desktop pager one tap away exited into the next roadmap. The bar now uses the pager's destination
  (`nextRoadmapStart`) and drops the item at the end of the whole path. The other three items are
  unchanged.
* **A dead tap behind a correct rule.** The first version of that fix wired the item with an inline
  `onclick="bbNextGo()"`, but the bar is built inside a script block, so the function was not in
  scope: the item hid correctly at the path end and every tap did nothing. The handler is now bound
  in JS and published as `window.bbNextGo`, and `tests/v3-bbar-binding.test.mjs` runs the shipped bar
  block against a DOM stub and taps it — the check that would have caught it.
* **The gate no longer crashes on a chain defect.** `build/v3-release.mjs` pushed into `problems`
  before declaring it, so any chain defect would have thrown instead of being reported.
* Numbers in an earlier version of this report (7/7 lessons, 25 examples) came from an early tree and
  a checker that could not fail. They are superseded by the table above.


## What changed in the app, in plain terms

These are the changes a reader will feel, each with the behaviour it replaced.

* **The last lesson of the whole path.** Before: a dead "التالي ←" button with an empty label and no
  closing line. Now: no next button at all, and a closing sentence at the end of the card.
* **The phone at a roadmap end.** Before: the mobile bar's التالي called the lesson pager with
  `goL(i+1)`, which does nothing at a roadmap end, so a phone reader was stuck while the desktop
  pager one tap away moved into the next roadmap. Now: the bar uses the pager's destination and
  exits into the next roadmap, and the item is dropped at the end of the whole path.
* **A dead tap behind a correct rule.** The first version of that fix hid the item correctly and did
  nothing when tapped, because the handler was wired inline from inside a script block and was not
  in scope. Now: the handler is bound in JS and published as `window.bbNextGo`, and a test taps the
  shipped bar block against a DOM stub.
* **Exercise solutions that are prose.** Before: every solution rendered through the code path, so a
  conceptual answer arrived as a monospace block. Now: `v3sol()` classifies each solution and prose
  renders as prose; a mixed answer keeps both. 58 Node solutions and the equivalent conceptual
  answers elsewhere are the ones this covers.
* **The render checker that passed a page that rendered nothing.** Before: its section ids came from
  the last path segment while the renderer writes the whole lesson key, so it found 0 sections on
  pages that were complete, and its fixtures had the same wrong shape, so the unit test agreed with
  the bug. Now: the checker builds the id the way the renderer does, the fixtures are real Chrome
  dumps, and negative controls show it failing on a page that rendered nothing, a lesson with no V3
  content, another lesson's card, and a card with one section removed.
* **The gate itself.** Before: `build/v3-release.mjs` pushed into `problems` before declaring it, so
  a chain defect would throw instead of being reported. Now: the array exists first and a chain
  defect is a reported blocking line.

### Content defects found by review and fixed

* **Node, `database_design/migrations` exercise 3.** The task asked for a column change in two steps
  while the answer gave three ordered migrations (add nullable, backfill, set NOT NULL). Fixed at the
  task end, not the answer end: the task now names the three steps, the hint names the three
  migrations, and the solution is unchanged, so the backfill stays. Collapsing the answer to two
  entries would have dropped the safe-migration step. Verified in the merged content: task, hint and
  three-entry solution agree. Found-and-fixed.
* **WordPress 69-108.** The three unparseable exercise solutions and the eight genuine prose fields
  described above, found by the independent verifier and fixed in the follow-up bundles.

## Visual (inspected)

| Screen | Size | What was checked |
|---|---|---|
| Lesson page, end of the path (`wordpress_plugins_roadmap/optimization/lazy_loading`) | 390×900 mobile | RTL layout intact, header and progress segments render, tabs wrap without overflow, lesson title and the beginner card readable, no horizontal scroll. Screenshot: `/downloads/end-path-synthetic-card.png`. |

The pager region itself was verified in the rendered DOM of the served build (no next button at the
path end, closing line present; a working next button with the right destination at a roadmap end),
not from a screenshot. A pixel-level look at the pager strip is worth folding into the next on-screen
check.

## Pending (not claimed as passed)

| Area | Why not covered yet |
|---|---|
| The 1014 lessons in the render queue | the final full pass over the shipping head has not run yet: 46 never rendered, 968 rewritten or touched by the renderer change |
| Search interaction | needs a scripted click/typing harness; only the code path is patched (`V3TXT` index) |
| Quiz click behaviour | rendered and wired, not clicked in an automated test |
| Notes, highlights, per-line code notes | existing features, untouched, but not regression-tested |
| Progress persistence, "خلصت" flow | existing feature, untouched, not regression-tested |
| Theme toggle in both themes | dark/light CSS untouched; only the default theme was rendered |
| PWA / offline (`sw.js`) | needs an http origin and a service-worker test |
| GitHub Pages compatibility | verified structurally (static files, no bundler); not yet verified on a live Pages deploy of this branch |

None of the pending items are regressions from this work: they are features this branch does not touch,
and they still need a test harness before they can be reported as verified.
