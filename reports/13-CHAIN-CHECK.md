# 13 — فحص سلسلة الدروس (nextLessonId)

**آخر تحديث:** 22 ديسمبر 2026 · **المدموج:** 938 من 1014 · **الفحص:** `node build/v3-release.mjs` (dry run)

الفحص بيقارن `nextLessonId` في كل درس مدموج بترتيب الموقع الفعلي (ترتيب `DATA` في `index.html`:
رود ماب ← قسم ← موضوع ← درس فرعي)، مش بترتيب الإنفنتوري. أي انحراف بيطلع blocker في بوابة
الإصدار، مش ملاحظة في تقرير بس.

## الحالة الحالية

| الفحص | النتيجة |
|---|---|
| دروس مدموجة بلا `nextLessonId` وليست آخر درس في المسار | **0** |
| دروس تشير إلى درس غير موجود في الإنفنتوري | **0** |
| دروس تشير إلى درس ليس التالي في ترتيب الموقع | **0** |
| دروس بتشير لنفسها | **0** |

يعني السلسلة مظبوطة على 938 درس المدموجة كلها، وزر «الدرس التالي» في الكارت بيفضل يوصّل للدرس
الصح في كل مكان.

## آخر المسار

آخر درس في المسار كله هو `wordpress_plugins_roadmap/optimization/lazy_loading` (الدرس 117 في
WordPress)، وده لسه من ضمن الـ 76 درس اللي بيتكتبوا. لما يتكتب:

- مالوش `nextLessonId` (مفيش بعده حاجة)، وده متوقع ومش عيب.
- الكارت بيطلّع سطر ختام بدل رابط الدرس التالي: «وصلت لآخر درس في المسار كله…».
- الباجر مابيرسمش زر «التالي» خالص في آخر درس؛ مكانه سطر ختام هادي.

الحالتين اتشافوا على الشاشة على `dist-qa` مخدوم على http: آخر درس حاليًا (لسه من غير محتوى V3)
بيطلع من غير زر «التالي» وبسطر الختام من الباجر، ودرس آخر مسار فيه محتوى (php_roadmap L110)
بيطلع بزرار شغال وبسطر «الدرس التالي» في الكارت. سطر الختام في الكارت نفسه اتأكد على نسخة مؤقتة
في `/tmp` بجسم درس حقيقي، لأن الدرس الأخير الحقيقي لسه من غير محتوى.

## الدروس اللي كانت بتقفز في السلسلة (تاريخيًا — اتصلحت)

| الدرس | كان | بقى |
|---|---|---|
| `react_roadmap/deployment/ci_cd` | `nextjs_roadmap/react_knowledge/react_hooks` | `wordpress_plugins_roadmap/php_knowledge/php_basics` |
| `laravel_roadmap/monitoring_logging/performance_monitoring` | فاضي | `nextjs_roadmap/react_knowledge/react_hooks` |
| `laravel_roadmap/basic_controllers/single_action_controllers` | `dependency_injection/constructor_injection` | `resource_controllers/restful_resources` + تصحيح `nextNote` |
| `git_roadmap/recovery/undo_mistakes` | فاضي | `javascript_roadmap/js_intro/what_is_js` |
| `wordpress_plugins_roadmap/widgets/register_widget` | `wpdb_basics/wpdb_class` | `widgets/widget_methods` |
| `javascript_roadmap/tooling/npm_yarn` | فاضي | `laravel_roadmap/php_knowledge/php_oop` |

## إزاي الفحص بيشتغل

`build/v3-release.mjs` بيقرا `DATA` و`V3` من `index.html`، بيبني ترتيب الموقع، وبعدين لكل درس مدموج
بيقارن `nextLessonId` بالدرس اللي بعده في الترتيب ده. النتيجة بتطبع في تشيك ليست الإصدار كـ
`N chain defect(s)` ومعاها أول 3 حالات. الغرض إن الدرس اللي رابطه غلط ميتنشرش، مش إنه يتلاحظ بعدين.
