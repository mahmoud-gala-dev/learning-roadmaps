// بيبني مسار التعلّم لكل تقنية من البيانات المسجّلة نفسها، مش من تخمين مكتوب بإيد.
// الإشارة الوحيدة الموثوقة في المحتوى هي `level` لكل درس (1 مبتدئ، 2 متوسط، 3 متقدم).
// القاعدة: متوسط مستوى القسم بيحدد طبقته، والمسار بيرتب بالطبقة وبعدها ترتيب الدوكس،
// وأقسام المراجع (faq / appendices / reference / glossary) بتروح الآخر لأنها للرجوع مش للتعلّم.
// لو كل الأقسام في طبقة واحدة أو مفيش مستويات مسجّلة، ترتيب الدوكس هو ترتيب التعلّم وبيتحفظ زي ما هو.
import fs from 'node:fs';
const base = new URL('../data/', import.meta.url);
const idx = JSON.parse(fs.readFileSync(new URL('index.json', base), 'utf8'));
const REF = /(^|[\s\-/])(faq|appendix|appendices|reference|glossary|cheat-?sheet|changelog|release[\s\-]?notes|credits?|licen[cs]e|contributing|acknowledg\w*)([\s\-/]|$)/i;

// أقسام مرجعية مش دروس تعلّم: صفحات الـAPI والـhooks والـlints في React، مكانها آخر المسار.
// صفحات ميتا/مرجع جوّه أقسام تعليمية (Release Notes، Upgrade Guide، Contribution Guide، Changelog، Credits، FAQ، Glossary):
// مش دروس تعلّم، فبتطلع من وسط القسم وبتتحط في آخر المسار في بلوك لوحده.
const META = /(^|[\s\-/])(release[\s\-]?notes?|upgrade[\s\-]?guide|contribution[\s\-]?guide|changelog|credits?|faq|glossary|appendix|appendices|cheat[\s\-]?sheet|about[\s\-]this[\s\-]documentation)([\s\-/:]|$)/i;

const REF_EXTRA = {
  react: ['react-overview','react-hooks','react-apis','react-dom-hooks','react-dom-components','react-dom-apis',
    'react-dom-client-apis','react-dom-server-apis','react-dom-static-apis','legacy-react-apis','eslint-plugin-react-hooks-lints']
};
const out = {
  schema: 'hub/v2-path',
  updated: new Date().toISOString().slice(0, 10),
  note: 'ترتيب مقترح للمبتدئ مبني على مستوى الدروس المسجّل: الأقسام الأسهل الأول، وأقسام المراجع (FAQ والملاحق) في الآخر. جوّه كل قسم الدروس مرتبة بالمستوى. ترتيب الدوكس الأصلي ما اتغيرش.',
  paths: {},
  tail: {},
  why: {}
};

for (const r of idx.roadmaps) {
  const mod = JSON.parse(fs.readFileSync(new URL(r.id + '.json', base), 'utf8'));
  const isMeta = l => META.test(String((l.title && l.title.en) || '') + ' ' + l.id.split('/').pop());
  const rows = mod.sections.map((s, i) => {
    const lv = s.lessons.filter(l => !isMeta(l)).map(l => l.level).filter(Boolean);
    const mean = lv.length ? lv.reduce((a, b) => a + b, 0) / lv.length : null;
    const title = String((s.title && s.title.en) || '') + ' ' + s.id;
    return { i, id: s.id, mean: mean === null ? null : +mean.toFixed(2), tier: mean === null ? 2 : Math.floor(mean), ref: REF.test(title) || (REF_EXTRA[r.id] || []).includes(s.id), n: lv.length };
  });
  const tiers = [...new Set(rows.map(x => x.tier))].sort();
  // صفحات الميتا اللي جوّه أقسام تعليمية (مش أقسام مرجعية) بتروح لآخر المسار
  const tail = [];
  rows.forEach(x => {
    if (x.ref) return;
    const sec = mod.sections[x.i];
    sec.lessons.forEach(l => { if (isMeta(l)) tail.push(l.id); });
  });
  out.tail[r.id] = tail;
  const noSignal = tiers.length <= 1;
  const order = noSignal ? rows.slice() : rows.slice().sort((a, b) => (a.ref - b.ref) || (a.tier - b.tier) || (a.i - b.i));
  out.paths[r.id] = order.map(x => x.id);
  const moved = [];
  order.forEach((x, pos) => {
    if (x.i !== pos) {
      const reasons = [];
      if (x.ref) reasons.push('قسم مراجع، مكانه الآخر');
      if (x.mean !== null) reasons.push('متوسط مستواه ' + x.mean + ' (طبقة ' + x.tier + ')');
      else reasons.push('مفيش مستوى مسجّل، اتعامل كمتوسط');
      moved.push({ id: x.id, from: x.i + 1, to: pos + 1, mean: x.mean, tier: x.tier, why: reasons.join(' · ') });
    }
  });
  out.why[r.id] = { sections: rows.length, tiers, noSignal, moved };
  console.log(r.id.padEnd(8), 'sections', String(rows.length).padStart(2), 'tiers', tiers.join('/'), 'noSignal', noSignal ? 'YES' : 'no ', 'moved', String(moved.length).padStart(2),
    moved.slice(0, 4).map(m => m.id + ':' + m.from + '->' + m.to).join(' '));
}
fs.writeFileSync(new URL('path.json', base), JSON.stringify(out, null, 1));
