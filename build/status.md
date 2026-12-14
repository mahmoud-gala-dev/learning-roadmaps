# Content standard tracking (not part of the site)

Standard A (old, thinner): 1-2 sentences per section, no code fences.
Standard B (new, from 2026-12-14 02:30): 2-4 sentences per section, code fences where they help, inline code for commands, no filler, no repeated sentences.

| roadmap | lessons | done | standard |
|---|---|---|---|
| django_roadmap | 134 | 134 | B (all 134) |
| git_roadmap | 130 | 130 | B (all 130) |
| javascript_roadmap | 98 | 98 | B (all 98) |
| laravel_roadmap | 126 | 126 | B (all 126) |
| nextjs_roadmap | 95 | 95 | B (all 95) |
| nodejs_roadmap | 105 | 105 | B |
| php_roadmap | 111 | 111 | B |
| react_roadmap | 97 | 97 | B |
| wordpress_plugins_roadmap | 118 | 118 | B |

Depth pass (redo A -> B): COMPLETE for all roadmaps (django 134, git 130, javascript 98, laravel 126 = 488 lessons).
Django depth pass complete 2026-12-14 03:17 (dj-deep-01..10, 134 lessons).
Note: merge.js now applies *-deep-*.json files last, so deep content wins over the original first-pass files (django-01..04 had been overwriting dj-deep-01..05 silently).

Git depth pass complete 2026-12-14 03:22 (git-deep-01..08, 130 lessons), commit a2084b3.

JavaScript depth pass complete (js-deep-01..07, 98 lessons). Laravel #31-126 still to do.

Laravel depth pass complete 2026-12-14 03:34 (laravel-deep-01..09, 126 lessons), commit 8b4789a.
All 1014 lessons across 9 roadmaps now at standard B (Next.js #1-12 added 2026-12-14 03:35, commit 6a77122).
Open item: per-lesson deep links (?lesson=...) not implemented. Main offered it to the user; do not start without his word.

UI pass 2026-12-14 09:43 (commits 8eb9386, 8580764, 1b0cacf):
- Scroll polish: themed scrollbars everywhere, smooth scroll + single offset (html scroll-padding-top 84/64, .lsec scroll-margin 0), code wraps (.ncode pre, .ln, pre code).
- Notes editor panel: header state chip, toolbar (bold/code/block/list/image), counts, autosave draft in localStorage key lrdraft:<ek>, noteFmt() renders bold + bullets.
- Prompt strip: official OpenAI + Claude SVG paths inline, copy check pop, idle float, shimmer on first view (scanAsk + IntersectionObserver).
Beginner layer (BEG + begCard in index.html): prototype on django_roadmap/python_knowledge/python_basics only. Waiting for main's go-ahead before the mass pass over the other 1013 lessons. Shape: {s: بالمصري البسيط, a: تشبيه, steps: [[do, see]...], terms: [[term, meaning]...], try:{t, want}}.

Beginner layer + diagrams (started 2026-12-14 09:46):
- System in index.html: BEG{} data + begCard() renderer, DIAG{} specs + diagSVG() with 8 types (flow, seq, tree, stack, state, cmp, mem, time). CSS blocks BEG1/DIAG1.
- Batch pipeline: write build/beg/*.json then `node build/merge-beg.js` (appends BEG["ek"]/DIAG["ek"] lines before try{window.begCard=begCard}, skips existing).
- Done: 5 lessons (django python_basics, python_oop, middleware_basics, django_overview, model_basics/defining_models).
- Remaining: 1009 lessons across all 9 roadmaps. Lessons with no meaningful diagram: 0 so far.
- Also fixed: mobile control bar (#rmBar collapses behind #rmBarTog 'Aa' at <=860px, CSS TOPBAR1).
