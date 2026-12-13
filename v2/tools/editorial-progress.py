#!/usr/bin/env python3
"""Count applied editorial additions; do not infer full review from length."""
import json
from pathlib import Path
root = Path(__file__).resolve().parent.parent
seen = set()
coverage = []
for path in sorted((root / 'data').glob('*.json')):
    data = json.loads(path.read_text())
    if data.get('schema') != 'hub/v2' or 'sections' not in data:
        continue
    lessons = [l for s in data['sections'] for l in s['lessons']]
    by_id = {l['id']: l for l in lessons}
    assert len(by_id) == len(lessons) and not seen.intersection(by_id), path
    seen.update(by_id)
    patch = root / 'content' / 'deepen' / path.name
    changes = json.loads(patch.read_text()) if patch.exists() else {}
    for lid, change in changes.items():
        assert lid in by_id, lid
        assert change.get('theoryAdd'), lid
        for para in change['theoryAdd']:
            assert para in by_id[lid]['theory'], lid
    coverage.append((path.stem, len(changes), len(lessons)))
for name, revised, total in coverage:
    print(f'{name:8} {revised:4}/{total:<4} distinct lessons with added explanation')
print(f'Total: {sum(row[1] for row in coverage)}/{len(seen)} (not a count of full editorial reviews).')
