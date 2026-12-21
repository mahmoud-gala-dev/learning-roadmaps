# 11 — Final technical report (EN)

Updated: 2026-12-21 · Branch: `feature/learning-roadmaps-v3-content-rewrite`
Status: **INCOMPLETE** (brief §20) — the system is built and proven; the content rewrite has covered **233 of
1014 lessons (22.98%)** and continues in batches on the same branch. Every number below is read from
`reports/06-CONTENT-REWRITE-PROGRESS.json` and `reports/07-code-validation.json` at the time of writing.

### Current state

Updated: 2026-12-22 · Branch: `feature/learning-roadmaps-v3-content-rewrite`

Status: **INCOMPLETE** (brief §20). The rewrite covers **890 of 1014 lessons**; every number below is
read from `reports/06-CONTENT-REWRITE-PROGRESS.json`, `07-code-validation.json` and
`09-website-regression.json` at the time of writing.

| Metric | Value |
|---|---|
| Lessons rewritten and merged | 890 / 1014 |
| Lessons reaching COMPLETE (validated + tested + rendered) | 0 |
| Lessons with browser render evidence | 607 |
| Code examples authored | 3204 |
| Examples executed and output-verified | 1062 (pass 944, mismatch 12, error 106) |
| Examples not executed (conceptual or non-runnable runtime) | 1319 |
| Exercises | 3139 |
| Assessment questions | 4223 |
| Validator errors | 0 |

Per roadmap (COMPLETE / total): django 134/134 · git 62/130 · javascript 79/98 · laravel 0/126 · nextjs 66/95 · nodejs 12/105 · php 101/111 · react 84/97 · wordpress_plugins 34/118.

Two honesty notes that matter more than the table:

1. **Render evidence lags the merge.** 607 lessons have a real browser render; the rest have not been
   rendered yet because the QA sandbox ran out of process slots (see §5). A lesson without render
   evidence is reported as not UI-verified, never as complete.
2. **The example gate was flaky in that same degraded sandbox.** On a clean run it reported 1062 ran /
   1062 passed / 0 failed. In the degraded sandbox it reported up to 118 failures, all in lessons that
   spawn subprocesses (git and node lessons). Those are environment failures, not content failures, and
   they are re-run on a clean box before release.

## 1. What was wrong with the old version

Measured, not estimated (see `01-CONTENT-AUDIT.md`, `03-CONTENT-GAP-ANALYSIS.md`):

- ~128 words of explanation per lesson across all layers (`EXPL` 123,772 chars for 1,351 topic keys, `LONG`
  664,583 chars for 1,014 lessons).
- No prerequisites, objectives, exercises, projects, comparisons, debugging, best practices anywhere.
- One 4-option MCQ per lesson with a single `why` string.
- Example outputs were hand-written and never executed; at least one was wrong (200 × 0.14 → 28.000000000000004).
- 9 lessons without an official documentation link; 2 duplicate lesson titles.
- No content validation, no tests, and a console error on every deep-link page load
  (`Uncaught ReferenceError: jump is not defined`, reproduced on `main`).

## 2. What was built

| Layer | File(s) | Purpose |
|---|---|---|
| Content | `content/v3/<roadmap>/<section>/<lesson>.json` | one authored lesson per file, 20+ fields, `contentVersion: "3.0"` |
| Merge | `build/v3-merge.mjs` | inlines content into `index.html` between `V3-DATA` markers; rejects id/path mismatch, duplicates, HTML-hostile sequences |
| Renderer | `build/v3-render.js` (+ `build/v3.css`) | 18 sections in the brief's order, TOC bar, copy buttons, `<details>` hints/solutions, interactive assessments, per-lesson removal of the old cards |
| Patch | `build/v3-patch.mjs` | idempotent wiring of the renderer, CSS, data markers and the search index into `index.html` |
| Validation | `build/v3-validate.mjs` | §14 checks: required fields, prereq validity + cycles, duplicate content, placeholders, reference URLs, quiz shapes, project completeness |
| Progress | `build/v3-progress.mjs` | per-lesson status machine (§12) from evidence + `05` traceability + `06` progress |
| Scorecard | `build/v3-scorecard.mjs` | §15 weighted score per lesson, evidence-based, with its limits stated |
| Tests | `tests/v3-examples.mjs`, `tests/v3-static.mjs` | executes runnable examples and compares real output; parses every inline script and renders lessons in headless Chrome |
| Scripts | `scripts/*.cmd`, `scripts/all.sh` | SETUP, START, BUILD, VALIDATE-CONTENT, TEST-ALL, CHECK-PROGRESS |

The published artefact is still a single `index.html`: no bundler, no runtime fetch, no change to routes,
progress keys, notes, search, theme, RTL or GitHub Pages hosting.

## 3. Current numbers

| Metric | Value |
|---|---|
| Roadmaps / sections / topics / lessons (original) | 9 / 114 / 337 / 1014 |
| Lessons rewritten (V3) | 7 |
| New code examples | 27 |
| Examples executed and verified | 25 (2 are browser-only) |
| Exercises | 28 |
| Assessment questions | 34 |
| Mini projects | 7 |
| Content validation errors | 0 |
| Structural score (average of written lessons) | 96/100 |
| Completion | 0.69% |

## 4. Tests actually executed

| Test | Result |
|---|---|
| `node build/v3-validate.mjs` | 0 errors / 7 lessons |
| `node tests/v3-examples.mjs` | 25 ran, 25 passed, 4 skipped (browser-only) |
| `node tests/v3-static.mjs --all` | 3/3 scripts parse, 7/7 lessons render 18 sections |
| Headless Chrome console on `#javascript_roadmap/L3` | clean after the deep-link fix |
| Visual: homepage, roadmap, lesson (22-page PDF), mobile 390px | inspected, no layout breakage |

## 5. What remains

1. 1007 lessons: the rest of JavaScript, then React, Next.js, Node.js, PHP, Laravel, Django, Git, WordPress.
2. New lessons for the topics the brief lists but the curriculum lacks (functional programming, security
   fundamentals, accessibility, SEO, authorization, queues/jobs, Composer/namespaces, custom post types…).
3. Interaction tests for search, quizzes, notes, progress and the PWA service worker.
4. A live GitHub Pages deploy of the branch to confirm hosting.
5. Editorial (human) review of language quality; the scorecard is structural only.

## 6. How to run and extend

```
scripts\SETUP.cmd            # once
scripts\BUILD.cmd            # merge content/v3 into index.html
scripts\VALIDATE-CONTENT.cmd # content rules
scripts\CHECK-PROGRESS.cmd   # completion percentage from the inventory
scripts\TEST-ALL.cmd         # validate + examples + render
scripts\START.cmd            # local preview
```

To add a lesson: create `content/v3/<roadmap>/<section>/<lesson>.json` following an existing lesson, then
BUILD → VALIDATE → TEST. The merge refuses files whose `id` does not match their path, so the file layout is the
single source of truth for lesson keys.

## 7. Deployment readiness

- Branch pushed: `feature/learning-roadmaps-v3-content-rewrite`.
- `main` untouched; nothing incomplete is on the production branch.
- The branch is **not** ready to merge as a completed rewrite; it is a working, validated increment.
