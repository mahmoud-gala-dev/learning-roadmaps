# 13 — فحص سلسلة الدروس (nextLessonId)

**التاريخ:** 22 ديسمبر 2026 · **الشجرة:** feature 68c4169 · **المدموج وقت الفحص:** 890 من 1014

الفحص يقارن `nextLessonId` في كل درس مدموج بترتيب الموقع الفعلي (ترتيب `DATA` في `index.html`:
رود ماب ← قسم ← موضوع ← درس فرعي)، لا بترتيب الإنفنتوري.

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
