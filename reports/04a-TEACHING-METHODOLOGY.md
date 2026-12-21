# 04 — Teaching methodology and the lesson template

## The fixed teaching sequence (brief §5)

Every V3 lesson is written in this order, and the renderer prints it in this order:

1. **Something familiar** → `introduction` opens with a scene from ordinary life, no technical words.
2. **A real problem** → `why` describes the pain that existed before the concept.
3. **Why the concept is needed** → the same `why` section, closing on what the concept buys the learner.
4. **The concept in simple Arabic** → `what`, one idea per paragraph.
5. **A real-life analogy** → `analogy.text`, plus `analogy.diagram` (a sentence the reader can picture) and
   the existing SVG diagram in the beginner card.
6. **The technical terminology** → `terms` and `glossary` use the required format: العربية (English).
7. **A visual representation** → diagram in the beginner card, tables for comparisons and error meanings.
8. **The simplest possible code** → `syntax` first, then example 1 of `examples` (always the smallest one).
9. **Line-by-line explanation** → `examples[].lines`, one row per meaningful line.
10. **Expected output** → `examples[].output`, and it is the *real* output for examples marked runnable.
11. **Change one element** → `examples[].experiments`, each naming the change and the new result.
12. **Gradual complexity** → examples go easy → medium → harder inside the lesson.
13. **Connect to previous lessons** → `prerequisites`, `nextLessonId`, `related`.
14. **Apply to a realistic project** → `miniProject`.
15. **Test understanding** → `quiz` with per-option explanations.

## Lesson sections (brief §6.1–6.20) and where they live

| Brief section | Field / renderer output |
|---|---|
| 6.1 مقدمة الدرس | `introduction` |
| 6.2 المتطلبات السابقة | `prerequisites` → clickable chips that jump to the lesson |
| 6.3 أهداف التعلم | `objectives` |
| 6.4 ما هو المفهوم؟ | `what` + `termEn` |
| 6.5 لماذا نحتاج إليه؟ | `why` |
| 6.6 تشبيه من الحياة | `analogy.text` + `analogy.diagram` + SVG diagram |
| 6.7 المصطلحات | `terms` |
| 6.8 الصيغة (Syntax) | `syntax.code` + `syntax.notes` |
| 6.9–6.10 أمثلة الكود وشرحها سطر بسطر | `examples[]` with `lines[]` |
| 6.11 نتيجة التنفيذ | `examples[].output` |
| 6.12 جرب بنفسك | `examples[].experiments` (and `setup` when a file/server is needed) |
| 6.13 الأخطاء الشائعة | `mistakes[]` — wrong code, why, the error, right code, prevention |
| 6.14 تصحيح الأخطاء | `debugging[]` — error message, meaning in Arabic, how to fix |
| 6.15 أفضل الممارسات | `bestPractices.must` / `.should` (mandatory vs recommended, kept apart) |
| 6.16 المقارنات | `comparisons[]` |
| 6.17 التمارين العملية | `exercises[]` — easy / medium / hard (+ real), hint and solution behind `<details>` |
| 6.18 اختبار الفهم | `quiz[]` — mcq, true/false, predict-the-output; each option explained |
| 6.19 مشروع صغير | `miniProject` |
| 6.20 الملخص والمراجع | `summary`, `glossary`, `references`, `nextLessonId` |

## Writing rules applied to every lesson

* Simple Arabic; every technical term appears as العربية (English) on first use, then is used consistently.
* Code, identifiers and syntax stay in English, never transliterated.
* No concept is used before its own lesson (the prerequisite graph is validated; cycles are rejected).
* No placeholder text: the validator rejects TODO/lorem/"هنا المحتوى".
* Outputs are not invented: examples marked `"run": true` are executed by `tests/v3-examples.mjs`, and a
  mismatch fails the build.
* One idea per paragraph, short paragraphs, no filler sentences.

## Quality bar enforced by the validator

Each lesson must have: 3+ objectives, 2+ terms, a syntax block, 1+ example with line explanations and output,
2+ mistakes with all five parts, 1+ debugging entry, 2+ mandatory best practices, 1+ comparison, 3+ exercises
covering easy/medium/hard with hints and solutions, 4+ quiz questions with `whyRight`, a mini project with 3+
steps, 3+ summary points, 2+ glossary entries and 1+ https reference. Anything missing is a build error.
