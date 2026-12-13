#!/usr/bin/env python3
"""دمج الشرح الموسّع في ملفات data/*.json.

الشكل: content/deepen/<tech>.json = { "<lesson id>": { "theoryAdd": [...], "internalsAdd": [...],
        "usageAdd": [...], "mistakesAdd": [...], "summaryPointsAdd": [...], "notes": {"<example index>": [{"line": n, "text": "..."}]} } }

آمن للتشغيل أكتر من مرة: أي فقرة موجودة بالفعل مش هتتكرر.
"""
import json, sys, glob, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'data')
DEEP = os.path.join(ROOT, 'content', 'deepen')
FIELDS = ['theoryAdd', 'internalsAdd', 'usageAdd', 'mistakesAdd', 'summaryPointsAdd']
TARGET = {'theoryAdd': 'theory', 'internalsAdd': 'internals', 'usageAdd': 'usage',
          'mistakesAdd': 'mistakes', 'summaryPointsAdd': 'summaryPoints'}

def norm(s):
    return ' '.join(str(s).split())

def merge_into(lesson, add):
    changed = 0
    for key, field in TARGET.items():
        items = add.get(key) or []
        if not items:
            continue
        if field in ('theory', 'internals'):
            cur = lesson.get(field) or ''
            have = norm(cur)
            new = [p for p in items if norm(p) not in have]
            if new:
                lesson[field] = (cur + '\n\n' if cur.strip() else '') + '\n\n'.join(new)
                changed += len(new)
        else:
            cur = list(lesson.get(field) or [])
            have = {norm(x) for x in cur}
            for p in items:
                if norm(p) not in have:
                    cur.append(p); have.add(norm(p)); changed += 1
            lesson[field] = cur
    notes = add.get('notes') or {}
    for idx, rows in notes.items():
        exs = lesson.get('examples') or []
        try:
            ex = exs[int(idx)]
        except (ValueError, IndexError):
            continue
        have = {int(n.get('line', -1)) for n in (ex.get('notes') or [])}
        for row in rows:
            if int(row.get('line', -1)) in have:
                continue
            ex.setdefault('notes', []).append(row)
            have.add(int(row.get('line', -1)))
            changed += 1
    if changed:
        lesson['deepened'] = '2026-12-13'
    return changed

def main():
    total = 0
    touched = []
    for path in sorted(glob.glob(os.path.join(DEEP, '*.json'))):
        tech = os.path.basename(path)[:-5]
        adds = json.load(open(path, encoding='utf-8'))
        dpath = os.path.join(DATA, tech + '.json')
        if not os.path.exists(dpath):
            print('skip: no data file for', tech); continue
        doc = json.load(open(dpath, encoding='utf-8'))
        index = {l['id']: l for s in doc['sections'] for l in s['lessons']}
        n = 0
        for lid, add in adds.items():
            l = index.get(lid)
            if not l:
                print('  ! مش لاقي الدرس:', lid); continue
            n += merge_into(l, add)
        if n:
            json.dump(doc, open(dpath, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
            touched.append((tech, n))
            total += n
    print('اتغير:', total, 'عنصر في', len(touched), 'ملف')
    for t, n in touched: print(f'  {t}: {n}')

if __name__ == '__main__':
    main()
