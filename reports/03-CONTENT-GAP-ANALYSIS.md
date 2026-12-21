# 03 — Content gap analysis

Measured against the V3.0 brief. Evidence: `reports/01-CONTENT-AUDIT.md` and the live data blocks in
`index.html` (counted, not estimated).

## Gap per required section

| Brief requirement | Exists today | Gap |
|---|---|---|
| 6.1 مقدمة الدرس | `LONG.beg` — one sentence | no scene-setting, no "why you should care", no beginner entry |
| 6.2 المتطلبات السابقة | nothing | the whole prerequisite graph is missing |
| 6.3 أهداف التعلم | nothing | — |
| 6.4 ما هو المفهوم؟ | `LONG.what` — one sentence | no intuitive definition, no English term, no formal definition |
| 6.5 لماذا نحتاج إليه؟ | `LONG.why` — one sentence | no before/after comparison |
| 6.6 تشبيهات من الحياة | one line in `BEG.a` | one analogy, no mapping to the concept, no limits |
| 6.7 التصور الذهني | `DIAG` SVG (good) | not connected to the explanation; no mental-model text |
| 6.8 شرح الصياغة | nothing | syntax never broken down element by element |
| 6.9 الأمثلة البرمجية | 1 example (`EXMP`) + 1 walkthrough (`WALK`) | brief asks for 5–12 progressive examples |
| 6.10 شرح سطر بسطر | `WALK.lines` | exists, but only for the single walkthrough example |
| 6.11 نتيجة التنفيذ | `EXMP.out`, `WALK.out` | never executed or verified |
| 6.12 جرب بنفسك | `BEG.try` — one prompt | no change-one-thing experiment with the resulting output |
| 6.13 الأخطاء الشائعة | `LONG.bad` — a bullet list | no wrong code, no error message, no corrected code, no prevention |
| 6.14 تصحيح الأخطاء | nothing | — |
| 6.15 أفضل الممارسات | nothing | — |
| 6.16 المقارنات | nothing | — |
| 6.17 التمارين العملية | nothing | — |
| 6.18 اختبار الفهم | 1 MCQ per lesson (`QUIZ`) | no true/false, predict-output, complete-code, fix-code, explain, write-program |
| 6.19 مشروع صغير | nothing | — |
| 6.20 الملخص والمراجعة | nothing | — |
| 6.21 الدرس التالي | next button only | no explanation of how lessons connect |
| 6.22 المراجع | 908 links of 1014 lessons | 9 lessons have no source at all |

## Gap per roadmap topic list (§8)

The brief lists a minimum topic set per roadmap. Comparing it with the 1014 existing topics:

| Roadmap | Brief topics missing from the curriculum | Verdict |
|---|---|---|
| JavaScript | "functional programming fundamentals", "security fundamentals", "how browsers execute JavaScript" (partially inside `what_is_js`) | 3 gaps |
| React.js | "application architecture", "accessibility" (present only as a passing mention), "deployment" | 3 gaps |
| Next.js | "authorization", "database integration", "SEO", "security", "error and loading states" (loading exists, error does not) | 5 gaps |
| Node.js | "validation", "logging", "streams" (present), "authorization" (auth only) | 3 gaps |
| PHP | "Composer", "namespaces", "APIs", "testing" | 4 gaps |
| Laravel | "services", "events", "queues", "jobs", "performance" | 5 gaps |
| Django | "middleware" (present), "security", "performance" (section exists, thin) | 2 gaps |
| Git | "recovery", "collaborative development" | 2 gaps |
| WordPress | "custom post types", "metadata", "Gutenberg integration" (section exists), "i18n" (section exists), "packaging" (section exists) | 2 gaps |

These become **new lessons appended to the curriculum tree** in the same section they belong to, marked
`"addedBy": "v3"` so the traceability matrix can tell original topics from added ones. No original topic is
removed (§2 and §8 both forbid it).

## Gap in the content itself

| Metric | Today | V3 target |
|---|---|---|
| Words per lesson (all explanatory layers combined) | ~128 | 900–1500 |
| Sections per lesson | 6 short fields | 18 sections |
| Examples per lesson | 1 (+1 walkthrough) | 3–6 (5+ for practical lessons) |
| Exercises per lesson | 0 | 3–4 (easy / medium / hard / real) |
| Quiz questions per lesson | 1 | 4–6 with per-option explanations |
| Projects | 0 | 1 mini project per lesson |
| Verified outputs | 0 | every example marked runnable is executed in CI |

## Consequences for the build

1. `EXPL`/`LONG` cannot be "improved" into this shape — a new layer is required (see `04-NEW-CURRICULUM-ARCHITECTURE.md`).
2. The old cards must disappear per lesson once its V3 replacement exists, or the page shows two standards at once.
3. Missing topics have to be added to `DATA` (curriculum tree) before their lessons can exist, and the
   traceability matrix has to distinguish original from added topics.
4. Every lesson needs a prerequisite list, so the prerequisite graph has to be authored roadmap by roadmap in
   teaching order — the order of the existing sections already matches a sensible progression, which is why
   the rewrite proceeds section by section, from the first section of a roadmap to the last.
