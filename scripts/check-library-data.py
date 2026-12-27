#!/usr/bin/env python3
"""자료실 자료(data/library/kfic.json, mfds.json)를 원본 CSV와 다시 맞춘다. 뽑는 코드(extract-library-data.mjs)와 따로 짠 검사다.
  python3 -I scripts/check-library-data.py [원본 폴더]   → 틀린 값이 있으면 종료 코드 1
숫자 대신 글자(Tr 등)가 든 칸이 빈칸으로 바뀐 것은 따로 알린다."""
import csv, json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/site-content/data')
KFIC = dict(kcal='일반성분에너지', water='일반성분수분', protein='일반성분단백질', fat='일반성분지질', carb='일반성분탄수화물', ash='일반성분회분',
            sfa='지방산총포화', mufa='지방산총단일불포화', pufa='지방산총다중불포화', sodium='무기질나트륨', refuse='폐기율')
MFDS = dict(kcal='에너지(kcal)', water='수분(g)', protein='단백질(g)', fat='지방(g)', carb='탄수화물(g)', sodium='나트륨(mg)', weight='식품중량')


def rows(name):
    with open(SRC / name, encoding='utf-8-sig', newline='') as f:
        return list(csv.DictReader(f))


def value(text):
    t = text.strip().replace(',', '')
    for unit in ('ml', 'mL', 'g'):
        t = t.removesuffix(unit)
    if t.strip() in ('', '-'):
        return None
    try:
        return float(t)
    except ValueError:
        return text  # Tr 같은 글자


def check(label, got, raw, cols, bad, notes):
    for k, col in cols.items():
        want, have = value(raw[col]), got.get(k)
        if isinstance(want, str):
            notes.append(f'{label} {col}: 원본은 "{want}", 우리 값은 {have}')
        elif (want is None) != (have is None) or (want is not None and abs(want - have) > 1e-9):
            bad.append(f'{label} {col}: 원본 {want}, 우리 값 {have}')


bad, notes, n = [], [], 0
kfic = {r['식품명한글']: r for r in rows('kfic-nutrition-20261019.csv')}
for r in json.loads((ROOT / 'data/library/kfic.json').read_text())['rows']:
    n += 1
    check(r['name'], r, kfic[r['name']], KFIC, bad, notes)
mfds = {(r['식품명'], r['식품기원명'], r['영양성분함량기준량']): r for r in rows('mfds-food-nutrition.csv') if not r['업체명'].strip() or r['업체명'] == '해당없음'}
for r in json.loads((ROOT / 'data/library/mfds.json').read_text())['rows']:
    n += 1
    key = (r['name'], r['origin'], r['basis'])
    if key not in mfds:
        bad.append(f'{key}: 원본에 없음')
        continue
    check(' '.join(key), r, mfds[key], MFDS, bad, notes)
for r in json.loads((ROOT / 'data/library/serving.json').read_text())['rows']:  # 1인분 값: 원본 PDF 대신 식품 영양정보 100g 값으로 맞춘다
    n += 1
    for k in ('kcal', 'sodium'):
        want = value(kfic[r['kfic']][KFIC[k]]) * r['weight'] / 100
        if abs(want - r[k]) > max(4, r[k] * 0.015):
            bad.append(f"1인분 {r['name']} {k}: 100g 값으로 계산하면 {want:.0f}, 적힌 값 {r[k]}")
print(f'자료 {n}줄 · 틀림 {len(bad)} · 글자 칸 {len(notes)}')
print('\n'.join(bad + notes))
sys.exit(1 if bad else 0)
