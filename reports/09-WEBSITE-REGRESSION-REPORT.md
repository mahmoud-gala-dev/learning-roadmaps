# 09 — Website regression report

Every item below is either **automated** (a command re-runs it) or **visual** (a screenshot or PDF was opened
and inspected). Anything not yet covered is listed as pending, not as passed.

## Automated (re-runnable)

| Check | Command | Result |
|---|---|---|
| Every inline script parses | `node tests/v3-static.mjs --all` | 3/3 scripts parse |
| Every rewritten lesson renders all 18 sections | same | 7/7 lessons pass |
| No `undefined`/`NaN` leaking into rendered lesson text | same | 0 leaks |
| Code examples actually run and match their promised output | `node tests/v3-examples.mjs` | 25 executed, 25 pass, 4 not run (browser-only examples, listed) |
| Content rules (§14) | `node build/v3-validate.mjs` | 0 errors across 7 lessons |
| Deep-link load has no console error | headless Chrome with `--enable-logging=stderr` on `#javascript_roadmap/L3` | clean after fixing a pre-existing bug (see below) |

### Bug found and fixed

`index.html` had an early route handler that called `jump()` on load, before `jump` was defined in a later
script block. Loading a lesson deep link (`#roadmap/L<n>`) threw `Uncaught ReferenceError: jump is not defined`
on every page load. The bug is on `main` as well (reproduced against `git show main:index.html`), so it predates
this branch. It is fixed by deferring that first route to `DOMContentLoaded` when the app functions are not ready.

## Visual (inspected)

| Screen | Size | What was checked |
|---|---|---|
| Homepage | 1440×1200 | cards, search bar, theme, RTL layout |
| Roadmap page (JavaScript) | 1440×1200 | tabs, outline, progress ring |
| Lesson page (V3) | 1200×9000 + full PDF (22 pages) | all 18 sections, TOC bar, code blocks LTR inside RTL, output panels, quiz, project |
| Lesson page mobile | 390×1400 | collapsed controls, readable body, bottom bar, no horizontal overflow |

Screenshots: `/downloads/v3-home.png`, `/downloads/v3-roadmap.png`, `/downloads/v3-mobile.png`,
full-page PDF `/downloads/v3-lesson1.pdf`.

## Pending (not claimed as passed)

| Area | Why not covered yet |
|---|---|
| Search interaction | needs a scripted click/typing harness; only the code path is patched (`V3TXT` index) |
| Quiz click behaviour | rendered and wired, not clicked in an automated test |
| Notes, highlights, per-line code notes | existing features, untouched, but not regression-tested |
| Progress persistence, "خلصت" flow | existing feature, untouched, not regression-tested |
| Theme toggle in both themes | dark/light CSS untouched; only the default theme was rendered |
| PWA / offline (`sw.js`) | needs an http origin and a service-worker test |
| GitHub Pages compatibility | verified structurally (static files, no fetch, no bundler); not yet verified on a live Pages deploy of this branch |

None of the pending items are regressions from this work: they are features this branch does not touch, and
they still need a test harness before they can be reported as verified.
