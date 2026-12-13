#!/usr/bin/env python3
"""Editorial review pass over the deepened lesson set.

Checks the whole v2 lesson corpus for signals that the added explanation is
lesson-specific and clean, and prints a machine-readable summary.
"""
import json, re, sys, collections
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ARABIC = re.compile(r'[\u0600-\u06FF]')
LATIN = re.compile(r'[A-Za-z0-9_`]')
# Arabic conjunction "و" glued between two Latin tokens, e.g. "git وGit".
GLUE = re.compile(r'([A-Za-z0-9_`\)\]])[ \t]+و([A-Za-z0-9_`\(])')
EMDASH = re.compile(r'[—–]')
THIN = 70

issues = collections.Counter()
details = collections.defaultdict(list)
para_index = collections.defaultdict(list)  # normalized paragraph -> lesson ids
per_lesson = []

total_lessons = 0
total_added_paras = 0
lens = []

for path in sorted((ROOT / 'data').glob('*.json')):
    data = json.loads(path.read_text())
    if data.get('schema') != 'hub/v2' or 'sections' not in data:
        continue
    tech = path.stem
    patch = ROOT / 'content' / 'deepen' / path.name
    changes = json.loads(patch.read_text()) if patch.exists() else {}
    for section in data['sections']:
        for lesson in section['lessons']:
            total_lessons += 1
            lid = lesson['id']
            ch = changes.get(lid, {})
            adds = ch.get('theoryAdd') or []
            total_added_paras += len(adds)
            if len(adds) < 4:
                issues['few_added_paragraphs'] += 1
                details['few_added_paragraphs'].append((lid, len(adds)))
            for p in adds:
                lens.append(len(p))
                norm = ' '.join(p.split())
                para_index[norm].append(lid)
                if not ARABIC.search(p):
                    issues['no_arabic'] += 1
                    details['no_arabic'].append((lid, p[:60]))
                if len(p) < THIN:
                    issues['thin_paragraph'] += 1
                    details['thin_paragraph'].append((lid, p))
                m = GLUE.search(p)
                if m:
                    issues['arabic_conjunction_glued'] += 1
                    details['arabic_conjunction_glued'].append((lid, p[max(0, m.start()-30):m.end()+30]))
                if EMDASH.search(p):
                    issues['emdash'] += 1
                    details['emdash'].append((lid, p[:80]))
                if p.strip().endswith(':'):
                    issues['ends_with_colon'] += 1
                    details['ends_with_colon'].append((lid, p[:60]))
            # other add fields
            for key in ('usageAdd', 'mistakesAdd', 'internalsAdd'):
                for p in ch.get(key) or []:
                    if not ARABIC.search(p):
                        issues[f'{key}_no_arabic'] += 1
                        details[f'{key}_no_arabic'].append((lid, p[:60]))
                    if EMDASH.search(p):
                        issues[f'{key}_emdash'] += 1
                        details[f'{key}_emdash'].append((lid, p[:80]))
            theory = lesson.get('theory') or ''
            per_lesson.append((lid, len(theory), len(adds)))

dup = {k: v for k, v in para_index.items() if len(set(v)) > 1}
print(f'lessons: {total_lessons}')
print(f'added theory paragraphs: {total_added_paras}')
if lens:
    lens_sorted = sorted(lens)
    print(f'paragraph length: min {lens_sorted[0]} median {lens_sorted[len(lens)//2]} max {lens_sorted[-1]}')
print(f'duplicate paragraphs across lessons: {len(dup)}')
for k, v in list(dup.items())[:10]:
    print('  DUP:', sorted(set(v))[:4], k[:80])
for k in sorted(issues):
    print(f'{k}: {issues[k]}')
    for row in details[k][:6]:
        print('   ', row)

short_theory = [x for x in per_lesson if x[1] < 700]
print(f'lessons with theory under 700 chars: {len(short_theory)}')
for row in short_theory[:15]:
    print('   ', row)
