# 03 — V3 content architecture

The brief allows the suggested schema to be adapted "rather than forcing an unnecessary rewrite of the
entire application" (§10). This is the adaptation that was actually built.

## Source of truth: one JSON file per lesson

```
content/v3/<roadmapId>/<sectionId>/<lessonId>.json
```

* The file's path **is** the lesson key: `javascript_roadmap/js_intro/what_is_js.json` →
  key `javascript_roadmap/js_intro/what_is_js`, which is the same key the app already uses (`x.ek`).
* `id` inside the file must equal that key — the merge step refuses anything else.
* One file per lesson means a batch can be written, reviewed, diffed and reverted per lesson, and two
  batches never touch the same file.

## Lesson schema (contentVersion 3.0)

```json
{
  "id": "roadmap/section/topic[/lesson]",
  "roadmapId": "", "sectionId": "", "topicId": "", "lessonId": "", "slug": "",
  "titleAr": "", "titleEn": "",
  "difficulty": "beginner | intermediate | advanced",
  "estimatedMinutes": 25,
  "prerequisites": ["<lesson key>"],
  "objectives": ["", "", ""],
  "introduction": "", "what": "", "termEn": "", "why": "",
  "analogy": { "text": "", "diagram": "" },
  "terms": [{ "ar": "", "en": "", "meaning": "" }],
  "syntax": { "code": "", "lang": "js", "notes": [""] },
  "examples": [{
    "title": "", "difficulty": "easy|medium|hard", "objective": "", "lang": "js",
    "setup": "", "code": "", "lines": [["<code line>", "<explanation>"]],
    "output": "", "experiments": [{ "change": "", "result": "" }],
    "related": ["<lesson key>"], "run": true, "runtime": "node"
  }],
  "mistakes": [{ "title": "", "wrong": "", "whyWrong": "", "error": "", "right": "", "prevent": "" }],
  "debugging": [{ "error": "", "meaning": "", "fix": "" }],
  "bestPractices": { "must": [""], "should": [""] },
  "comparisons": [{ "a": "", "b": "", "when": "" }],
  "exercises": [{ "level": "easy|medium|hard|real", "task": "", "hint": "", "solution": "", "lang": "js" }],
  "quiz": [{ "type": "mcq|truefalse|predict", "q": "", "options": [""], "answer": 0,
             "whyRight": "", "whyWrong": ["", ""] }],
  "miniProject": { "title": "", "goal": "", "steps": [""], "deliverable": "" },
  "summary": [""],
  "glossary": [{ "ar": "", "en": "", "meaning": "" }],
  "references": [{ "title": "", "url": "https://..." }],
  "nextLessonId": "",
  "contentVersion": "3.0"
}
```

Fields the brief lists but that are **derived instead of stored**: `levelId`, `moduleId`, `chapterId` come
from the curriculum tree (`DATA`) at render time, so a lesson cannot disagree with the tree about where it
lives. `mentalModel` is the `analogy` object plus the existing `DIAG` diagram, which the beginner card keeps
rendering. `realLifeExamples` is the `examples` array (every example carries its own real-life framing).

## Build pipeline

| Script | What it does |
|---|---|
| `build/v3-patch.mjs` | one-time/idempotent patch of `index.html`: data markers, renderer block, stylesheet, search hook. Safe to re-run. |
| `build/v3-merge.mjs` | reads every `content/v3/**/*.json`, checks id/path agreement, duplicates and HTML-hostile sequences, then replaces the `V3` block inside `index.html` between `/*V3-DATA:BEGIN*/` and `/*V3-DATA:END*/`. |
| `build/v3-validate.mjs` | the automated content validator (§14) plus the progress file (§18). |
| `tests/v3-examples.mjs` | executes every example marked `"run": true` and compares real stdout with the promised output. |
| `tests/v3-static.mjs` | parses every inline script and renders lessons in headless Chrome, checking all 18 sections and no `undefined`/`NaN` leaks. |

`index.html` remains the only published artefact. Nothing is fetched at runtime, so offline/PWA behaviour,
deep links and GitHub Pages hosting are unchanged.

## Renderer

`build/v3-render.js` (injected between `/*V3-RENDER:BEGIN*/` and `/*V3-RENDER:END*/`) adds:

* `v3Card(x)` — builds the 18 sections in the order the brief specifies, with a sticky section index, copy
  buttons on every code block, `<details>` hints/solutions, and interactive quiz buttons that reveal why the
  right answer is right and why the chosen wrong one is wrong.
* one extra `lessonTab` layer that, **only when a V3 lesson exists**: removes the old `c-walk`, `c-ex`,
  `c-life`, `c-long` and `c-quiz` cards (so no outdated explanation stays visible), keeps the official-doc
  link button, and inserts the V3 body after the beginner card.
* `V3TXT` search index, so the existing search box also finds words inside V3 lessons.

Backward compatibility: a lesson with no V3 file renders exactly as before. Routes (`#roadmap/L<n>`), the
outline, progress keys (`sk`), notes, quiz storage and the theme are untouched.

## Content versioning

Every lesson carries `"contentVersion": "3.0"`; the validator rejects anything else. The lesson header shows
the version, difficulty and estimated time, so a reader can tell which standard a page follows.
