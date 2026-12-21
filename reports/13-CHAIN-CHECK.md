# 13 — فحص سلسلة الدروس (nextLessonId)

**آخر تحديث:** 22 ديسمبر 2026 · **الشجرة:** بعد دمج إصلاحات السلسلة الستة · **المدموج:** 918 من 1014

الفحص يقارن `nextLessonId` في كل درس مدموج بترتيب الموقع الفعلي (ترتيب `DATA` في `index.html`:
رود ماب ← قسم ← موضوع ← درس فرعي)، لا بترتيب الإنفنتوري.

## الحالة النهائية

- **0** درس بلا `nextLessonId`.
- **0** درس يشير إلى درس غير موجود.
- **1** درس يشير إلى درس ليس التالي في ترتيب الموقع (تفصيله تحت).

| الدرس | يشير إلى | التالي فعليًا في الموقع |
|---|---|---|
| `javascript_roadmap/tooling/npm_yarn` | `javascript_roadmap/tooling/webpack` | `laravel_roadmap/php_knowledge/php_oop` |

السبب: `npm_yarn` هو آخر درس في `javascript_roadmap` في ترتيب الموقع (موضع 361 من 1014)، و`webpack`
قبله بثلاثة دروس (358)، والترتيب في آخر المسار: `webpack` ← `babel` ← `eslint` ← `npm_yarn`. فالرابط
الصح هو أول درس في الرود ماب اللي بعده.

## الستة اللي اتصلحوا

| الدرس | كان | بقى |
|---|---|---|
| `react_roadmap/deployment/ci_cd` | `nextjs_roadmap/react_knowledge/react_hooks` | `wordpress_plugins_roadmap/php_knowledge/php_basics` |
| `laravel_roadmap/monitoring_logging/performance_monitoring` | فاضي | `nextjs_roadmap/react_knowledge/react_hooks` |
| `laravel_roadmap/basic_controllers/single_action_controllers` | `dependency_injection/constructor_injection` | `resource_controllers/restful_resources` + تصحيح `nextNote` |
| `git_roadmap/recovery/undo_mistakes` | فاضي | `javascript_roadmap/js_intro/what_is_js` |
| `wordpress_plugins_roadmap/widgets/register_widget` | `wpdb_basics/wpdb_class` | `widgets/widget_methods` |
| `javascript_roadmap/tooling/npm_yarn` | فاضي | `tooling/webpack` (لسه مش مظبوط — الصح `laravel_roadmap/php_knowledge/php_oop`) |

## النتيجة

- **0** درس يشير إلى `nextLessonId` غير موجود في الإنفنتوري.
- **3** دروس تشير إلى درس ليس التالي في ترتيب الموقع.
- **3** دروس بلا `nextLessonId` وليست آخر درس في رود مابها.

## الدروس الثلاثة التي تقفز في السلسلة

| الدرس | يشير إلى | التالي فعليًا في الموقع |
|---|---|---|
| `laravel_roadmap/basic_controllers/single_action_controllers` | `laravel_roadmap/dependency_injection/constructor_injection` | `laravel_roadmap/resource_controllers/restful_resources` |
| `react_roadmap/deployment/ci_cd` | `nextjs_roadmap/react_knowledge/react_hooks` | `wordpress_plugins_roadmap/php_knowledge/php_basics` |
| `wordpress_plugins_roadmap/widgets/register_widget` | `wordpress_plugins_roadmap/wpdb_basics/wpdb_class` | `wordpress_plugins_roadmap/widgets/widget_methods` |

## الدروس الثلاثة بلا رابط تالٍ

`git_roadmap/recovery/undo_mistakes` · `javascript_roadmap/tooling/npm_yarn` ·
`laravel_roadmap/monitoring_logging/performance_monitoring`

كلها في وسط رود مابها، فالقارئ بيفقد زر «الدرس التالي» في نص المسار. السلسلة نفسها مش مكسورة
(الموقع بيتنقل بالترتيب)، والنقص في الرابط فقط.

## مين بيصلحها

دي دروس كاتبها عمال المحتوى، فالإصلاح عندهم مش عندي: تعديل حقل واحد (`nextLessonId`) في كل ملف
من الستة. المشكلة مش في الريندر ولا في الترتيب.
