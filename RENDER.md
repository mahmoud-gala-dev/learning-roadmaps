# Render evidence — how to produce it in a clean sandbox

The render check opens the built site in Chrome and confirms that a V3 lesson renders its full card.
Its output is what `reports/CONTENT-REWRITE-PROGRESS.json` uses to move a lesson from `CODE_TESTED` to
`UI_VERIFIED` (and therefore `COMPLETE`), so the final build depends on it.

Read this whole file before the first run. Two rules matter:

1. **Never kill a render run.** Each lesson is one `google-chrome --headless` process and Chrome
   forks children. A run killed by a bash timeout orphans them, and a sandbox that cannot reap them
   dies: the predecessor of this desk accumulated 11,486 zombie processes against a budget of 15,672
   and then could not fork at all. Size each chunk so it finishes on its own, and let it.
2. **The checker must be shown to fail.** A green check that cannot go red proves nothing. Before
   trusting any number this produces, run `node tests/v3-checker.test.mjs`; it must be 7/7, and its
   fixtures are real Chrome dumps, not hand-written fragments.

## The checker

`tests/v3-judge.mjs` exports `judge(dom, ek)`. It strips `<script>`/`<style>` from the dump and looks
only at the rendered card:

* a `.v3card` inside `#lc`;
* 18 `section.v3sec` whose ids are `v3s-<lesson key with every non-alphanumeric as a dash>-<key>`;
* card text over 500 chars;
* every section has a non-empty `<h4>`;
* no `<p>/<li>/<dd>/<span>/<div>/<h4>` whose whole text is `undefined` or `NaN` (inside `pre`, `code`
  or a table it is legitimate lesson content and passes).

The id must be derived from the **whole** lesson key. The renderer builds it that way
(`var base='v3s-'+x.ek.replace(/[^a-z0-9]/gi,'-')+'-'` in `build/v3-render.js`). An earlier version of
the checker used only the last path segment (`v3s-php-history-intro`), which never matches a real
page: it reported all 18 sections missing on pages that rendered all 18, and because its fixtures
were written with the same wrong shape the unit test still passed. That is why a page showing a
*different* lesson's card is now also a test case: it must fail.

### Fixtures

`tests/fixtures/` holds real dumps of the served build, produced by `node tests/make-fixtures.mjs`
(needs `dist-qa/`, so run `node build/v3-split.mjs` first). Two negative controls are permanent:

* `real-no-card.html` — a real page that rendered nothing; judged under a real key it must fail;
* the same file judged under `wordpress_plugins_roadmap/optimization/lazy_loading` — a lesson with no
  V3 content yet; it must fail.

The other fixtures are a real rendered card (must pass with 18 sections), a real card with one
section removed (must fail with 17), `undefined` in prose (must fail) and `undefined` inside `pre`
(must pass). Regenerate the fixtures only when the renderer or the page shell changes, and commit
them: the test reads them from disk.

## Setup

```bash
git clone https://github.com/mahmoud-gala-dev/learning-roadmaps.git
cd learning-roadmaps
git checkout feature/learning-roadmaps-v3-content-rewrite
node --version          # 22.x
which google-chrome     # or google-chrome-stable / chromium
```

No npm install is needed. The scripts use only Node's standard library and the Chrome binary.

## Build what you render

The check runs against the split QA build, not the 19 MB single file:

```bash
node build/v3-patch.mjs      # renderer + css from build/v3-render.js and build/v3.css into index.html
node build/v3-merge.mjs      # writes the V3 data block into index.html
node build/v3-split.mjs      # writes dist/ and dist-qa/ (per-roadmap data)
```

## The render command

One chunk at a time. `--missing` renders only lessons with no `ok` entry yet, so chunks never repeat
work and you can stop and resume freely.

```bash
node tests/v3-static.mjs --dist --missing --max 10 --conc 3
```

**`--dist` is required, and it is not just a path change.** The split page fetches
`v3-data/<roadmap>.json`, and Chrome refuses `fetch` from a `file://` document, so a split page opened
from disk renders nothing at all and every lesson would fail. `--dist` rebuilds `dist-qa/` and serves
it over `http://127.0.0.1:<random port>` from inside the same process. That is also why the http
server and Chrome must not block each other: the runner spawns Chrome asynchronously.

* `--max 10` is the chunk size. On a one-core box 10 lessons at `--conc 3` take about 50-70 s.
  Never raise `--conc` above 4 on one core, and never raise `--max` above 12.
* Give the bash call at least 110 s and let it finish. If it is still running when the call returns,
  that run is lost work but not damage — rerun with a smaller `--max`.

To render one roadmap only:

```bash
node tests/v3-static.mjs --dist --only wordpress_plugins_roadmap --missing --max 10 --conc 3
```

How many are left:

```bash
node build/v3-progress.mjs    # prints "N/1014 complete" and the per-roadmap line
```

Which lessons specifically need a pass (the answer to "what changed since the evidence was made"):

```bash
node build/v3-render-queue.mjs --write   # writes reports/render-queue.json
```

It diffs `content/v3` between the tree named in the evidence file's `verifiedWith.tree` and `HEAD`, and
splits the result into lessons that were never rendered and lessons whose text was rewritten after
their entry was produced. An entry is evidence for the text that was in the build when it ran, so a
rewritten lesson has to be rendered again even though its entry still says `ok`. Render exactly the
keys it lists, not the whole build.

## Where the evidence goes

`reports/09-website-regression.json`. The script merges into it: lessons it did not test in this run
keep their previous entry, and lessons it did test are replaced. Do not delete the file between
chunks, and do not hand-write it.

Shape:

```json
{
  "verifiedWith": {
    "method": "browser render of each lesson against the served split build (dist-qa over http on 127.0.0.1)",
    "rules": ["a .v3card inside #lc", "18 section.v3sec whose ids are v3s-<key>-<name>", "..."],
    "tree": "<commit the evidence was produced on>",
    "runs": [{ "tree": "...", "lessons": 10, "ok": 10, "method": "served split build" }]
  },
  "scripts": [{ "n": 1, "ok": true }],
  "lessons": [
    { "ek": "php_roadmap/array_functions/array_sorting", "ok": true, "missing": [], "badValue": false, "sections": 18, "chars": 6698 }
  ],
  "errors": []
}
```

* `ek` — the lesson key, exactly as in `reports/02-CURRICULUM-INVENTORY.json`.
* `ok` — `true` only when the page rendered the V3 card, all 18 keyed sections were present, and no
  `undefined`/`NaN` leaked into the text.
* `sections` / `chars` — the per-lesson counters `judge()` returns. An entry that has them proves
  itself; a partial run keeps the file's `verifiedWith` block and appends its own run record, so
  evidence produced by different chunks on different trees stays traceable instead of being silently
  credited to one tree.

A lesson counts toward `COMPLETE` only when its entry has `ok: true` **and** the lesson also has
validation and example evidence. Adding an entry by hand to make a count go up would be a lie in the
deliverable; the final report says which lessons were verified in a browser and which were not.

## What is not covered

`--dump-dom` shows the DOM, not the pixels. It does not catch layout, overlap or RTL breakage; that
needs a screenshot or the preview at https://mahmoud-gala-dev.github.io/learning-roadmaps/v3-preview/
at mobile width. Anything reported as done to the user is verified on the screen they will look at,
not only in this file.

The example gate is separate: `node tests/v3-examples.mjs` must print `failed 0`. If it does not, the
failing lesson keys are content findings, not environment noise, in a clean sandbox.
