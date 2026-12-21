# Render evidence — how to produce it in a clean sandbox

The lesson render check opens the built site in Chrome and confirms that a V3 lesson renders its
full card. Its output is what `reports/CONTENT-REWRITE-PROGRESS.json` uses to move a lesson from
`CODE_TESTED` to `UI_VERIFIED` (and therefore `COMPLETE`), so the final build depends on it.

Read this whole file before the first run. The one rule that matters: **never kill a render run.**

## Why the rule exists

Each lesson is one `google-chrome --headless` process, and Chrome forks children. If a run is
killed by a bash timeout, those children are orphaned. The sandbox that produced this file could
not reap them: it accumulated 11,486 zombie processes against a per-user budget of 15,672, after
which Chrome refused to start with `pthread_create: Resource temporarily unavailable`. Nothing
inside the sandbox can free zombies. So: size each chunk so it finishes on its own, and let it.

## Setup

```bash
git clone https://github.com/mahmoud-gala-dev/learning-roadmaps.git
cd learning-roadmaps
git checkout feature/learning-roadmaps-v3-content-rewrite
git pull --ff-only
node --version          # 22.x is what the tooling is tested on
which google-chrome     # or google-chrome-stable / chromium
```

No npm install is needed. The scripts use only Node's standard library and the Chrome binary.

## Build what you render

The render check runs against the split QA build, not the 14 MB single file:

```bash
node build/v3-merge.mjs      # writes the V3 data block into index.html
node build/v3-split.mjs      # writes dist/ and dist-qa/ (per-roadmap data)
```

`--dist` in the command below rebuilds `dist-qa/` itself, so running `v3-split.mjs` first is only
needed if you want to inspect the build.

## The render command

One chunk at a time. `--missing` renders only lessons with no `ok` entry yet, so chunks never
repeat work and you can stop and resume freely.

```bash
node tests/v3-static.mjs --dist --missing --max 10 --conc 3
```

* `--max 10` is the chunk size. On a one-core box 10 lessons at `--conc 3` take about 50-70 s.
  If a run is close to the bash timeout, lower it (`--max 6`); never raise `--conc` above 4 on one
  core, and never raise `--max` above 12.
* Give the bash call at least 110 s and let it finish. If it is still running when the call
  returns, that run is lost work but not damage — just rerun with a smaller `--max`.
* **Do not `pkill`, `kill`, or `timeout`-kill Chrome or the node process.** That is what creates
  zombies. If something is stuck, wait for the call to return.

To render one roadmap only, or a section:

```bash
node tests/v3-static.mjs --dist --only php_roadmap --missing --max 10 --conc 3
node tests/v3-static.mjs --dist --only php_roadmap/array_functions --conc 3
```

How many are left:

```bash
node build/v3-progress.mjs    # prints "N/1014 complete" and the per-roadmap line
```

## Where the evidence goes

`reports/09-website-regression.json`. The script merges into it: lessons it did not test in this
run keep their previous entry, and lessons it did test are replaced. Do not delete the file
between chunks, and do not hand-write it.

Shape:

```json
{
  "scripts": [{ "n": 1, "ok": true }],
  "lessons": [
    { "ek": "php_roadmap/array_functions/array_sorting", "ok": true, "missing": [], "badValue": false }
  ],
  "errors": []
}
```

* `ek` — the lesson key, exactly as in `reports/02-CURRICULUM-INVENTORY.json` (`lessonList[].ek`).
* `ok` — `true` only when the page rendered the V3 card, all 18 section headings were present, and
  no `undefined`/`NaN` leaked into the text.
* `missing` — the section headings that were absent (empty when `ok`).
* `badValue` — `true` when `undefined`/`NaN` appeared in the card text.
* `errors` — one line per lesson that failed, `"<ek>: missing=... badValue=..."`.

A lesson counts toward `COMPLETE` only when its entry has `ok: true` **and** the lesson also has
validation and example evidence. Adding an entry by hand to make a count go up would be a lie in
the deliverable; the final report says which lessons were verified in a browser and which were not.

## Where to put it and what to hand back

Push the evidence to its own branch, not to the feature branch:

```bash
git checkout -b v3/render-evidence
git add reports/09-website-regression.json
git commit -m "render evidence: <N> lessons"
git push -u origin v3/render-evidence
```

Hand that branch back to the merge/QA desk; do not merge it yourself and do not touch
`content/v3/`, `index.html`, `v3-preview/` or `dist*/`. If you want to bundle it instead, the desk
takes a `git bundle` of the branch.

## Two other things a clean sandbox can do while it is there

* Re-run the example gate, which was flaky in the degraded sandbox:
  `node tests/v3-examples.mjs` — it must print `failed 0`. If it does not, report the failing
  lesson keys; they are content findings, not environment noise, when the sandbox is clean.
* Spot-check a lesson in a real browser at mobile width, since headless dumps do not catch layout:
  the preview at https://mahmoud-gala-dev.github.io/learning-roadmaps/v3-preview/ is the same
  split build.
