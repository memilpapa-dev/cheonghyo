// 식약처 통합식품영양성분정보(음식) → 국·찌개·죽 영양 비교 페이지 자동 생성
//   NUTRITION_DATA=/path/to/data node src/compose/nutrition-soup.mjs → content/generated/dish-nut-*.json
// 같은 이름 음식의 변형(된장국_두부 등)·측정 방식(가정식 분석, 외식 분석, 급식 산출)이 달라 영양값이 갈리는 모습이 페이지의 고유 가치다.
// 제외: 프랜차이즈 업체 제공 행, 농진청(국가표준식품성분표) 출처 행. 급식 3종처럼 값이 똑같은 행은 한 줄로 합친다.
import fs from 'node:fs';
import path from 'node:path';
import { romanize } from '../lib.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const DATA = process.env.NUTRITION_DATA || '/mnt/project-files/site-content/data';
const OUT = path.join(ROOT, 'content/generated');
fs.mkdirSync(OUT, { recursive: true });
const SRC = 'mfds-food-nutrition';
const MIN_VARIANTS = +(process.env.MIN_VARIANTS || 3);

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
const [head, ...body] = parseCsv(fs.readFileSync(path.join(DATA, 'mfds-food-nutrition.csv'), 'utf8').replace(/^﻿/, ''));
const H = Object.fromEntries(head.map((h, i) => [h, i]));
const SOUP = new Set(['국 및 탕류', '찌개 및 전골류', '죽 및 스프류']);
// 국물 밖 한식(밥·볶음·면·구이)도 같은 방식으로 다룬다. 변형이 4건 이상인 이름만(국물류는 3건).
const MEAL = new Set((process.env.MEAL_CATS || '밥류,볶음류,면 및 만두류,구이류').split(','));
const LABEL = { '국 및 탕류': '국·찌개·죽', '찌개 및 전골류': '국·찌개·죽', '죽 및 스프류': '국·찌개·죽', '밥류': '밥', '볶음류': '볶음', '면 및 만두류': '면·만두', '구이류': '구이' };
const ORIGIN = { '2': '', '3': '', '4': '', };
const originShort = s => s.replace(/\(.*\)/, m => m).replace('초등학교급식(재료량 기반 산출 함량)', '초등 급식').replace('중고등학교급식(재료량 기반 산출함량)', '중고등 급식').replace('산업체급식(재료량 기반 산출 함량)', '산업체 급식').replace('가정식(분석 함량)', '가정식 분석').replace('외식(분석함량)', '외식 분석').replace('외식(재료량 기반 산출함량)', '외식 산출');
const num = s => (s === '' || s == null || isNaN(+s) ? null : +s);
const fmt = (n, d = 1) => n == null ? '-' : (Math.round(n * 10 ** d) / 10 ** d).toLocaleString('ko-KR', { maximumFractionDigits: d });

const groups = new Map();
for (const r of body) {
  if (r.length < head.length - 2) continue;
  if (!SOUP.has(r[H['식품대분류명']]) && !MEAL.has(r[H['식품대분류명']])) continue;
  if (r[H['식품기원명']].startsWith('외식(프랜차이즈')) continue;
  if (r[H['출처명']] === '농촌진흥청(국가표준식품성분표)') continue;
  const full = r[H['식품명']].trim();
  const [base, ...rest] = full.split('_');
  const g = groups.get(base.trim()) || { name: base.trim(), cat: r[H['식품대분류명']], rows: [] };
  g.rows.push({ variant: rest.join(' ').replace(/간편조리세트\s*/, '간편조리 '), origin: originShort(r[H['식품기원명']]), unit: r[H['영양성분함량기준량']],
    kcal: num(r[H['에너지(kcal)']]), prot: num(r[H['단백질(g)']]), fat: num(r[H['지방(g)']]), carb: num(r[H['탄수화물(g)']]), na: num(r[H['나트륨(mg)']]), sugar: num(r[H['당류(g)']]), fiber: num(r[H['식이섬유(g)']]), chol: num(r[H['콜레스테롤(mg)']]) });
  groups.set(base.trim(), g);
}

const records = [];
const riceRows = [];
for (const g of groups.values()) {
  // 같은 변형·같은 값이면 한 줄로 합친다 (급식 3종 등)
  const merged = new Map();
  for (const r of g.rows) {
    if (r.kcal == null || r.na == null) continue;
    const k = [r.variant, r.unit, r.kcal, r.prot, r.fat, r.carb, r.na].join('|');
    const m = merged.get(k) || { ...r, origins: new Set() };
    m.origins.add(r.origin); merged.set(k, m);
  }
  const rows = [...merged.values()];
  const unit = (() => { const c = {}; rows.forEach(r => (c[r.unit] = (c[r.unit] || 0) + 1)); return Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0]; })();
  const use = rows.filter(r => r.unit === unit).sort((a, b) => a.na - b.na);
  if (use.length < (SOUP.has(g.cat) ? MIN_VARIANTS : MIN_VARIANTS + 1)) continue;
  if (Math.max(...use.map(r => r.na)) <= 5 && g.cat === '밥류') { riceRows.push({ name: g.name, use }); continue; }
  const lo = use[0], hi = use[use.length - 1];
  const naVals = use.map(r => r.na), kcalVals = use.map(r => r.kcal);
  const med = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const label = r => (r.variant || '기본') ;
  const byOrigin = {};
  for (const r of use) for (const o of r.origins) (byOrigin[o] ||= []).push(r);
  const avg = (v, k) => { const a = v.map(x => x[k]).filter(x => x != null); return a.length ? a.reduce((s, x) => s + x, 0) / a.length : null; };
  const originRows = Object.entries(byOrigin).map(([o, v]) => [o, `${v.length}건`, fmt(avg(v, 'kcal')), fmt(avg(v, 'prot')), fmt(avg(v, 'fat')), fmt(avg(v, 'carb')), fmt(avg(v, 'na'), 0)]);
  const slug = `${romanize(g.name)}-yeongyang`;
  const blocks = [];
  blocks.push({ kind: 'table', heading: '나트륨 낮은 순으로 본 자료', caption: `${unit} 기준. 같은 이름 음식의 변형·측정 방식별 값`, source: SRC, origin: 'source', columns: ['변형', '측정', '열량(kcal)', '단백질(g)', '나트륨(mg)'],
    rows: use.slice(0, 14).map(r => [label(r), [...r.origins].join('·'), fmt(r.kcal), fmt(r.prot), fmt(r.na, 0)]) });
  blocks.push({ kind: 'table', heading: '가장 낮은 값과 가장 높은 값', caption: `자료 ${use.length}건 가운데`, source: `${SRC}:derived`, origin: 'derived', columns: ['항목', '가장 낮은 쪽', '가장 높은 쪽', '높은 쪽 ÷ 낮은 쪽'],
    rows: [
      ['나트륨(mg)', `${fmt(Math.min(...naVals), 0)} (${label(lo)})`, `${fmt(Math.max(...naVals), 0)} (${label(hi)})`, naVals.some(v => v === 0) ? '-' : `${(Math.max(...naVals) / Math.min(...naVals)).toFixed(1)}배`],
      ['열량(kcal)', fmt(Math.min(...kcalVals)), fmt(Math.max(...kcalVals)), Math.min(...kcalVals) > 0 ? `${(Math.max(...kcalVals) / Math.min(...kcalVals)).toFixed(1)}배` : '-'],
      ['나트륨 중앙값(mg)', fmt(med(naVals), 0), '', ''],
    ].filter(x => x) });
  if (originRows.length >= 2) blocks.push({ kind: 'table', heading: '측정 방식별 평균', caption: `${unit} 기준 평균. 같은 이름이라도 분석한 값과 재료량으로 계산한 값이 섞여 있습니다`, source: `${SRC}:derived`, origin: 'derived', columns: ['측정 방식', '건수', '열량(kcal)', '단백질(g)', '지방(g)', '탄수화물(g)', '나트륨(mg)'], rows: originRows });
  const lowNa = fmt(lo.na, 0), hiNa = fmt(hi.na, 0);
  records.push({
    id: `dish-nut-${slug}`, type: 'dish', section: 'food', slug,
    title: `${g.name} 영양, 자료 ${use.length}건을 견주면`, title_key: ["순두부찌개", "열무 된장국", "멸치볶음"].includes(g.name) ? `${g.name} 열량 비교표` : `${g.name} 영양`,
    question: `${g.name}은 자료마다 열량과 나트륨이 얼마나 다른가요?`,
    answer: `${g.name}은 식약처 영양 자료에 ${use.length}건이 있고 ${unit} 기준 나트륨이 ${lowNa}mg에서 ${hiNa}mg까지 벌어집니다. 열량은 ${fmt(Math.min(...kcalVals))}~${fmt(Math.max(...kcalVals))}kcal입니다.`,
    keywords: [`${g.name} 영양`, `${g.name} 나트륨`, `${g.name} 칼로리`], unique_keys: [`mfds:nut:${g.name}`],
    blocks, _med: med(naVals), _kcal: med(kcalVals), _unit: unit, related: [], brand_relation: /곰탕|설렁탕|갈비탕|사골|꼬리/.test(g.name) ? 'indirect' : 'none',
    category: g.cat, status: 'draft', generated_from: `${SRC}:derived`, _variants: use.length,
  });
}
// 간이 거의 없는 곡물밥(보리·현미·흑미·팥·수수 등)은 쪽마다 값이 같아 한 쪽으로 합쳐 비교한다
if (riceRows.length >= 3) {
  const avg2 = (a, k) => { const v = a.map(x => x[k]).filter(x => x != null); return v.length ? v.reduce((p, q) => p + q, 0) / v.length : null; };
  const rr = riceRows.map(x => ({ name: x.name, n: x.use.length, kcal: avg2(x.use, 'kcal'), prot: avg2(x.use, 'prot'), carb: avg2(x.use, 'carb'), na: avg2(x.use, 'na') })).sort((a, b) => b.kcal - a.kcal);
  records.push({ id: 'dish-nut-japgokbap-bigyo-yeongyang', type: 'dish', section: 'food', slug: 'japgokbap-bigyo-yeongyang', title: '곡물밥 영양 비교 — 보리·현미·흑미·팥·수수·기장', title_key: '곡물밥 종류별 열량 비교',
    question: '보리밥, 현미밥, 흑미밥은 열량과 나트륨이 얼마나 다른가요?',
    answer: `곡물밥 ${rr.length}가지는 100ml 기준 열량이 ${fmt(Math.min(...rr.map(x => x.kcal)))}~${fmt(Math.max(...rr.map(x => x.kcal)))}kcal이고 나트륨은 평균 5mg 이하로, 간을 하지 않는 밥의 값입니다.`,
    keywords: ['보리밥 열량', '현미밥 열량', '잡곡밥 영양'], unique_keys: ['mfds:nut:grain-rice'], related: [], brand_relation: 'none', category: '밥류', status: 'draft', generated_from: `${SRC}:derived`,
    blocks: [{ kind: 'table', heading: '곡물밥 종류별 평균 (100ml 기준)', caption: '같은 종류의 급식·외식 산출 값을 평균했습니다', source: `${SRC}:derived`, origin: 'derived', columns: ['종류', '자료 건수', '열량(kcal)', '탄수화물(g)', '단백질(g)', '나트륨(mg)'], rows: rr.map(x => [x.name, `${x.n}건`, fmt(x.kcal), fmt(x.carb), fmt(x.prot), fmt(x.na, 1)]) },
      { kind: 'table', heading: '열량 순위', caption: '가장 높은 밥과 가장 낮은 밥', source: `${SRC}:derived`, origin: 'derived', columns: ['구분', '종류', '열량(kcal)'], rows: [['가장 높은 쪽', rr[0].name, fmt(rr[0].kcal)], ['가장 낮은 쪽', rr[rr.length - 1].name, fmt(rr[rr.length - 1].kcal)], ['차이', '', `${(rr[0].kcal - rr[rr.length - 1].kcal).toFixed(1)}kcal`]] }] });
}
// 순위: 단위(100g/100ml)가 같은 음식끼리 나트륨 중앙값 순위·가장 가까운 음식
for (const [u, lab] of new Set(records.map(r => `${r._unit}|${LABEL[r.category]}`)).values().map(x => x.split('|'))) {
  const grp = records.filter(r => r._unit === u && LABEL[r.category] === lab).sort((a, b) => b._med - a._med);
  const kr = [...grp].sort((a, b) => b._kcal - a._kcal);
  grp.forEach((r, i) => {
    const near = [grp[i - 1], grp[i + 1]].filter(Boolean);
    r.blocks.push({ kind: 'table', heading: `${u} 기준 ${lab} ${grp.length}가지 중 위치`, caption: '변형별 중앙값으로 순위를 매겼습니다 (1위가 가장 높음)', source: `${SRC}:derived`, origin: 'derived', columns: ['항목', '이 음식', '순위'],
      rows: [['나트륨 중앙값(mg)', fmt(r._med, 0), `${i + 1}위`], ['열량 중앙값(kcal)', fmt(r._kcal), `${kr.indexOf(r) + 1}위`], ...near.map(n => [`나트륨이 가까운 ${n.title_key.replace(' 영양', '')}`, fmt(n._med, 0), `${grp.indexOf(n) + 1}위`])] });
  });
}
for (const r of records) { delete r._med; delete r._kcal; delete r._unit; }
// 링크: 같은 대분류 안에서 변형 수 순으로 이웃을 연결 (들어오는 링크 확보)
const byCat = {};
for (const r of records) (byCat[r.category] ||= []).push(r);
for (const list of Object.values(byCat)) {
  list.sort((a, b) => b._variants - a._variants);
  list.forEach((r, i) => {
    const nxt = list[(i + 1) % list.length], prv = list[(i - 1 + list.length) % list.length];
    r.next_question = nxt.id !== r.id ? nxt.id : undefined;
    r.related = [...new Set([prv.id, list[(i + 2) % list.length].id])].filter(x => x !== r.id);
  });
}
const existing = new Set(fs.readdirSync(OUT).filter(f => f.startsWith('dish-nut-')));
for (const f of existing) fs.unlinkSync(path.join(OUT, f));
for (const r of records) { delete r._variants; fs.writeFileSync(path.join(OUT, `${r.id}.json`), JSON.stringify(r)); }
console.log(`영양 비교 페이지 ${records.length}개 (변형 ${MIN_VARIANTS}가지 이상)`);
