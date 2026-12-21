# 09 — Website regression report

Every item below is either **automated** (a command re-runs it) or **visual** (an image was opened and
inspected). Anything not yet covered is listed as pending, not as passed.

**Tree:** feature/learning-roadmaps-v3-content-rewrite at 5073733 · **Build:** 938 of 1014 lessons ·
**Date:** 22 December 2026.

## Automated (re-runnable)

| Check | Command | Result on this tree |
|---|---|---|
| Every inline script parses | syntax check of each inline `<script>` in `dist-qa/index.html` | **3/3 parse** |
| Content rules (§14) | `node build/v3-validate.mjs` | **938/1014 lessons validated, 0 errors** |
| Code examples run and match their promised output | `node tests/v3-examples.mjs` | **1086 executed, 1086 pass, 0 failing**, 2286 not executed here (PHP/WordPress examples whose runtime this box does not run) |
| Render: every written lesson renders its full card | `node tests/v3-static.mjs --dist --missing --max 10 --conc 3` | **918 entries verified on the served split build** (tree 2ed1b52); the 20 WordPress lessons merged at 5073733 are **pending a delta render** |
| The render checker can fail | `node tests/v3-checker.test.mjs` | **7/7**, fixtures are real Chrome dumps; negative controls: a page that rendered nothing, a lesson with no V3 content, another lesson's card, a card with one section removed |
| Lesson chain (`nextLessonId` vs site order) | `node build/v3-release.mjs` (dry run) | **0 chain defects** |
| Mobile bar's التالي goes where the desktop pager goes | `node tests/v3-bbar.test.mjs` | **1014/1014 lessons correct**, and the item is dropped at the end of the whole path |
| Mobile bar's التالي actually navigates when tapped | `node tests/v3-bbar-binding.test.mjs` | **6/6**: handler attached, mid-path forward, roadmap end into the next roadmap, nothing at the path end, item hidden there and back mid-path |
| Release gate | `node build/v3-release.mjs` | **BLOCKING on one item only:** "only 938 of 1014 lessons written". Validation, examples and lesson count otherwise clean. |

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
| The 20 lessons merged at 5073733 | delta render on the served build not done yet |
| Search interaction | needs a scripted click/typing harness; only the code path is patched (`V3TXT` index) |
| Quiz click behaviour | rendered and wired, not clicked in an automated test |
| Notes, highlights, per-line code notes | existing features, untouched, but not regression-tested |
| Progress persistence, "خلصت" flow | existing feature, untouched, not regression-tested |
| Theme toggle in both themes | dark/light CSS untouched; only the default theme was rendered |
| PWA / offline (`sw.js`) | needs an http origin and a service-worker test |
| GitHub Pages compatibility | verified structurally (static files, no bundler); not yet verified on a live Pages deploy of this branch |

None of the pending items are regressions from this work: they are features this branch does not touch,
and they still need a test harness before they can be reported as verified.
