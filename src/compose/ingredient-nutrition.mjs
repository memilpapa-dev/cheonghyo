// 재료 페이지(ing-*)에 식품산업클러스터진흥원 식품 영양정보(100g당)를 붙인다
//   node src/compose/cookrcp01.mjs && node src/compose/ingredient-nutrition.mjs
// 재료 이름이 영양 자료의 첫 이름(쉼표 앞)과 같은 것만 붙인다. 이름이 다르면 붙이지 않는다(추측 금지).
// 값의 '-'는 미측정, 'tr'은 미량이다(자료 설명 기준). 청효 제품 측정값으로 쓰지 않는다.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const DATA = process.env.NUTRITION_DATA || '/mnt/project-files/site-content/data';
const GEN = path.join(ROOT, 'content/generated');
const SRC = 'kfic-nutrition';

function parseCsv(text) {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur.replace(/\r$/, '')); rows.push(row); row = []; cur = ''; }
    else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows;
}
const [head, ...body] = parseCsv(fs.readFileSync(path.join(DATA, 'kfic-nutrition-20261019.csv'), 'utf8').replace(/^﻿/, ''));
const H = Object.fromEntries(head.map((h, i) => [h, i]));
const get = (r, k) => { const v = (r[H[k]] ?? '').trim(); return v === '' ? '-' : /^tr$/i.test(v) ? '미량' : v; };
const norm = s => s.replace(/\s+/g, '');
const byName = new Map();
for (const r of body) {
  if (r.length < 40) continue;
  const parts = r[H['식품명한글']].split(',').map(s => s.trim());
  const base = norm(parts[0]);
  const e = byName.get(base) || [];
  e.push({ r, state: parts.slice(1).join(' ') || '기본' });
  byName.set(base, e);
}

const done = [];
let added = 0;
for (const f of fs.readdirSync(GEN).filter(x => x.startsWith('ing-'))) {
  const rec = JSON.parse(fs.readFileSync(path.join(GEN, f), 'utf8'));
  const name = norm(rec.title_key.replace(/^재료\s*/, ''));
  const hits = byName.get(name);
  if (!hits || rec.blocks.some(b => b.source === `${SRC}:2026-10`)) continue;
  const rows = hits.slice(0, 12);
  const energy = rows.map(h => h.r[H['일반성분에너지']]).map(Number).filter(n => !isNaN(n));
  rec.blocks.push({ kind: 'table', heading: `${rec.title_key.replace(/^재료\s*/, '')} 100g당 영양 (상태별 ${hits.length}건)`, caption: `식품 영양정보 2026-10. '-'는 미측정, '미량'은 극소량. 청효 제품을 잰 값이 아닙니다`,
    source: `${SRC}:2026-10`, origin: 'source', columns: ['상태', '열량(kcal)', '탄수화물(g)', '단백질(g)', '지질(g)', '수분(g)'],
    rows: rows.map(h => [h.state, get(h.r, '일반성분에너지'), get(h.r, '일반성분탄수화물'), get(h.r, '일반성분단백질'), get(h.r, '일반성분지질'), get(h.r, '일반성분수분')]) });
  rec.blocks.push({ kind: 'table', heading: '무기질 (mg/100g)', caption: '같은 상태별 값', source: `${SRC}:2026-10`, origin: 'source', columns: ['상태', '칼슘', '철', '칼륨', '나트륨', '인'],
    rows: rows.map(h => [h.state, get(h.r, '무기질칼슘'), get(h.r, '무기질철'), get(h.r, '무기질카륨'), get(h.r, '무기질나트륨'), get(h.r, '무기질인')]) });
  if (hits.length >= 2 && energy.length >= 2) {
    const lo = Math.min(...energy), hi = Math.max(...energy);
    const loS = hits.find(h => +h.r[H['일반성분에너지']] === lo).state, hiS = hits.find(h => +h.r[H['일반성분에너지']] === hi).state;
    rec.blocks.push({ kind: 'table', heading: '상태에 따라 열량이 달라지는 폭', caption: '같은 재료의 가장 낮은 상태와 가장 높은 상태', source: `${SRC}:derived`, origin: 'derived', columns: ['구분', '상태', '열량(kcal/100g)'],
      rows: [['가장 낮은 쪽', loS, String(lo)], ['가장 높은 쪽', hiS, String(hi)], ['차이', '', lo > 0 ? `${(hi / lo).toFixed(1)}배` : '-']] });
  }
  const base = hits[0];
  const e = +base.r[H['일반성분에너지']], c = +base.r[H['일반성분탄수화물']], pr = +base.r[H['일반성분단백질']], fa = +base.r[H['일반성분지질']];
  if ([e, c, pr, fa].every(x => !isNaN(x)) && e > 0) {
    const kc = c * 4, kp = pr * 4, kf = fa * 9, tot = kc + kp + kf;
    if (tot > 0 && Math.abs(tot - e) / e <= 0.35) rec.blocks.push({ kind: 'table', heading: `열량은 어디서 나오나 (${base.state})`, caption: '탄수화물·단백질 4kcal/g, 지방 9kcal/g으로 어림한 비율입니다(식이섬유·알코올 제외 추정)', source: `${SRC}:derived`, origin: 'derived', columns: ['영양소', '100g당(g)', '열량 기여 비율'],
      rows: [['탄수화물', String(c), `${Math.round(kc / tot * 100)}%`], ['단백질', String(pr), `${Math.round(kp / tot * 100)}%`], ['지방', String(fa), `${Math.round(kf / tot * 100)}%`]] });
  }
  rec.unique_keys = [...(rec.unique_keys || []), `kfic:${name}`];
  done.push({ f, rec, e: isNaN(e) ? 0 : e, name });
  added++;
}
// 열량 순위 표와 이웃 링크 (들어오는 링크 확보)
done.sort((a, b) => b.e - a.e);
done.forEach((d, i) => {
  const up = done[i - 1], dn = done[i + 1];
  d.rec.blocks.push({ kind: 'table', heading: `열량이 가까운 재료 (${done.length}가지 중 ${i + 1}위)`, caption: `${d.rec.title_key.replace(/^재료\s*/, '')} 첫 번째 상태 기준, 100g당 열량 순위`, source: `${SRC}:derived`, origin: 'derived', columns: ['재료', '열량(kcal/100g)', '순위'],
    rows: [up && [up.rec.title_key.replace(/^재료\s*/, ''), String(up.e), `${i}위`], [d.rec.title_key.replace(/^재료\s*/, ''), String(d.e), `${i + 1}위`], dn && [dn.rec.title_key.replace(/^재료\s*/, ''), String(dn.e), `${i + 2}위`]].filter(Boolean) });
  d.rec.related = [...new Set([...(d.rec.related || []), up?.rec.id, dn?.rec.id].filter(Boolean))];
  fs.writeFileSync(path.join(GEN, d.f), JSON.stringify(d.rec));
});
console.log(`재료 페이지 ${added}개에 영양 표 추가`);
