// 식약처 레시피(COOKRCP01) → 음식 페이지 + 재료 페이지 레코드 자동 생성
//   node src/compose/cookrcp01.mjs   → content/generated/*.json (status: draft)
// 원칙: 표·단계·수치는 원천 값 그대로. 설명 문장은 데이터로 만든 고정 문형이라 수치를 지어내지 않는다.
// 원천에 없는 결합 데이터(같은 종류 중앙값 비교, 같은 재료를 쓰는 요리, 재료별 사용 요리 목록)가 페이지의 고유 가치다.
import fs from 'node:fs';
import path from 'node:path';
import { readJson, romanize } from '../lib.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const OUT = path.join(ROOT, 'content/generated');
const src = readJson(path.join(ROOT, 'data/source/cookrcp01.json'));
const INCLUDE = new Set(['반찬', '국&찌개', '밥', '일품']);   // 후식·기타는 사이트 주제(한식 한 끼)와 멀어 보류
const BEEF = /(소고기|쇠고기|한우|사골|양지|사태|우족|도가니|꼬리)/;
const GROUP = /^(주재료|부재료|재료|양념장|양념|소스|육수|국물|고명|드레싱|반죽|속재료|만두소|기타|곁들임|토핑)(\s*[:：]\s*|\s+)/;
// 같은 재료의 다른 표기 → 대표 이름 (재료 페이지가 둘로 쪼개지지 않게)
const SYN = { '쇠고기': '소고기', '다진쇠고기': '다진소고기', '다진마늘': '마늘', '마늘다진것': '마늘', '대두유': '식용유', '카놀라유': '식용유', '포도씨유': '식용유', '콩기름': '식용유', '흰설탕': '설탕',
  '브로컬리': '브로콜리', '노랑파프리카': '노란파프리카', '황파프리카': '노란파프리카', '홍파프리카': '빨간파프리카', '빨강파프리카': '빨간파프리카', '들깻가루': '들깨가루', '계란': '달걀',
  '녹말가루': '녹말', '감자전분': '녹말', '전분': '녹말', '플레인요구르트': '플레인요거트', '후춧가루': '후추', '흰후춧가루': '흰후추', '올리브오일': '올리브유', '청고추다진것': '다진청고추',
  '파슬리다진것': '다진파슬리', '다진대파': '다진파', '매실청': '매실액', '모짜렐라치즈': '모차렐라치즈', '청피망': '피망', '정종': '청주', '물녹말': '물전분', '고운고춧가루': '고춧가루', '어린잎채소': '어린잎' };
// 너무 기본이라 재료 페이지로 만들 가치가 없는 것
const NO_PAGE = new Set(['물', '소금', '후추', '흰후추', '설탕', '식용유', '깨', '참깨', '통깨', '깨소금', '청주', '맛술', '물엿', '올리고당', '물전분', '달걀물', '볶은소금', '천일염']);

// ── 한국어 조사 ──
const hasBatchim = w => { const c = [...w.replace(/[^가-힣]/g, '')].pop(); return c ? (c.charCodeAt(0) - 0xac00) % 28 !== 0 : false; };
const josa = (w, a, b) => w + (hasBatchim(w) ? a : b);
const roJosa = w => { const c = [...w.replace(/[^가-힣]/g, '')].pop(); if (!c) return w + '로'; const j = (c.charCodeAt(0) - 0xac00) % 28; return w + (j === 0 || j === 8 ? '로' : '으로'); };

// ── 재료 문자열 파싱 ──
// 양 뒤에 쉼표 없이 다음 재료가 이어지면 끊는다: '대파 2.5g 다진 마늘 1.25g' → 두 개
const UNIT = '(?:g|kg|mg|ml|mL|L|l|cc|개|큰술|작은술|숟가락|스푼|컵|장|쪽|줄기|마리|모|알|봉지|봉|포기|뿌리|송이|cm|T|t|약간|적당량|조금)';
const GLUED = new RegExp(`([\\d.\\/]+\\s*${UNIT}\\)?)\\s+(?=[가-힣][가-힣\\s]{0,10}?[\\d(])`, 'g');
function splitTop(s) {
  s = s.replace(GLUED, '$1,'); const out = []; let d = 0, cur = ''; for (const ch of s) { if (ch === '(') d++; if (ch === ')') d = Math.max(0, d - 1); if ((ch === ',' || ch === '\n') && d === 0) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; }
export function parseParts(raw) {
  const s = (raw || '').replace(/<br\s*\/?>/gi, '\n').replace(/[•●▶■◆·]/g, '\n').replace(/\[[^\]]*\]/g, '').replace(/\d+\s*인분\s*기준/g, '');
  const items = [];
  for (let t of splitTop(s)) {
    t = t.replace(/^[^:：]*[:：]\s*/, m => (m.length < 14 ? '' : m)).trim();
    t = t.replace(GROUP, '').trim();
    if (!t) continue;
    const m = t.match(/^([^(\d]+?)\s*(\(.*\)|[\d.\/]+.*|약간|적당량|적량|조금)?$/);
    if (!m || !m[2]) continue;                       // 양이 없는 줄(제목·묶음 이름)은 버림
    let name = m[1].replace(/\s+/g, ' ').trim();
    // '아귀찜양념 다진 양파'처럼 묶음 이름이 붙은 경우 앞 단어를 뗀다
    name = name.replace(/^\S*(양념장|양념|소스|드레싱|재료|오일)\s+/, '').trim();
    if (!/[가-힣]/.test(name) || name.length > 12) continue;
    const amount = m[2].replace(/^\(|\)$/g, '').replace(/\s+/g, ' ').trim();
    items.push({ name, amount });
  }
  return items;
}
const norm = n => { const k = n.replace(/\s+/g, ''); return SYN[k] || SYN[n] || k; };

// ── 레시피 정리 ──
const recipes = [];
for (const r of src.rows) {
  if (!INCLUDE.has(r.RCP_PAT2)) continue;
  const parts = parseParts(r.RCP_PARTS_DTLS);
  const steps = [];
  for (let i = 1; i <= 20; i++) { const v = r['MANUAL' + String(i).padStart(2, '0')]; if (v && v.trim()) steps.push(v.replace(/^\s*\d+\s*[.)]\s*/, '').replace(/[a-zA-Z]\s*$/, '').replace(/\s*\n\s*/g, ' ').trim()); }
  if (parts.length < 3 || steps.length < 3) continue;   // 데이터가 모자란 레시피는 페이지로 만들지 않음
  const num = k => (r[k] === '' || r[k] == null || isNaN(Number(r[k])) ? null : Number(r[k]));
  recipes.push({ seq: r.RCP_SEQ, name: r.RCP_NM.replace(/\s+/g, ' ').trim(), pat: r.RCP_PAT2, way: r.RCP_WAY2, parts, steps,
    ings: [...new Set(parts.map(p => norm(p.name)))], tip: (r.RCP_NA_TIP || '').replace(/\s+/g, ' ').trim(),
    nut: { eng: num('INFO_ENG'), car: num('INFO_CAR'), pro: num('INFO_PRO'), fat: num('INFO_FAT'), na: num('INFO_NA') } });
}

// 같은 종류 중앙값
const median = a => { const s = a.filter(x => x != null).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
const medByPat = {};
for (const p of INCLUDE) { const rs = recipes.filter(r => r.pat === p); medByPat[p] = Object.fromEntries(['eng', 'car', 'pro', 'fat', 'na'].map(k => [k, median(rs.map(r => r.nut[k]))])); }

// 재료 → 레시피
const byIng = new Map();
for (const r of recipes) for (const i of r.ings) { if (!byIng.has(i)) byIng.set(i, []); byIng.get(i).push(r); }
const ING_MIN = 5;
const STAPLE = new Set(['물', '소금', '후추', '설탕', '식용유', '참기름', '깨', '참깨', '통깨', '간장', '마늘', '파', '대파', '쪽파', '식초', '올리고당', '물엿', '청주', '맛술', '미림']);
const ingPages = [...byIng.entries()].filter(([n, rs]) => rs.length >= ING_MIN && !NO_PAGE.has(n));
const ingSet = new Set(ingPages.map(([n]) => n));

// 비슷한 레시피 (주재료 겹침, 기본양념 제외)
const core = r => r.ings.filter(i => !STAPLE.has(i));
const DF = new Map(); for (const r of recipes) for (const i of new Set(core(r))) DF.set(i, (DF.get(i) || 0) + 1);
const idf = i => Math.log(recipes.length / (DF.get(i) || 1));
// 흔한 재료(양파·고춧가루 등) 하나로 이어 붙지 않게: 겹친 재료의 IDF 합 비율 + 같은 종류 가산, 드문 재료 1개 이상 필수
function similar(r, n = 4) {
  const a = new Set(core(r)); const wa = [...a].reduce((t, i) => t + idf(i), 0);
  return recipes.filter(o => o !== r).map(o => {
    const b = new Set(core(o)); const inter = [...b].filter(x => a.has(x));
    const wi = inter.reduce((t, i) => t + idf(i), 0); const wb = [...b].reduce((t, i) => t + idf(i), 0);
    const s = wi / (wa + wb - wi || 1) + (o.pat === r.pat ? 0.05 : 0);
    return { o, inter, s, rare: inter.some(i => (DF.get(i) || 0) <= recipes.length * 0.05) };
  }).filter(x => x.inter.length >= 2 && x.rare && x.s >= 0.15).sort((x, y) => y.s - x.s).slice(0, n);
}

// slug
const used = new Set();
const slugOf = (base, extra) => { let s = romanize(base).slice(0, 60) || 'item'; if (used.has(s)) s = `${s}-${extra}`; used.add(s); return s; };
for (const r of recipes) r.slug = slugOf(r.name, r.seq);
const ingSlug = new Map(ingPages.map(([n]) => [n, slugOf(n, 'ing')]));

const PATDESC = { '반찬': '반찬', '국&찌개': '국물 요리', '밥': '밥 요리', '일품': '한 그릇 요리' };
const WAYV = { '끓이기': '끓여서', '굽기': '구워서', '볶기': '볶아서', '찌기': '쪄서', '튀기기': '튀겨서' };
const fmt = v => (v == null ? '-' : String(Math.round(v * 10) / 10));
const cmp = (v, m) => (v == null || m == null ? '-' : v > m * 1.2 ? '많은 편' : v < m * 0.8 ? '적은 편' : '비슷');

fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
let nDish = 0, nIng = 0;
for (const r of recipes) {
  const main = core(r).slice(0, 3);
  const sims = similar(r);
  const way = WAYV[r.way] ? `${WAYV[r.way]} ` : '';
  const n = r.nut;
  const answer = `${josa(r.name, '은', '는')} ${roJosa(main.join('·') || r.ings.slice(0, 3).join('·'))} ${way}만드는 ${PATDESC[r.pat]}입니다. 재료 ${r.parts.length}가지, ${r.steps.length}단계이고${n.eng != null ? ` 1인분 열량은 ${fmt(n.eng)}kcal` : ''}${n.na != null ? `, 나트륨은 ${fmt(n.na)}mg` : ''}입니다.`;
  const m = medByPat[r.pat];
  const blocks = [
    { kind: 'relation', heading: '주재료 → 요리', from: main.map(i => ({ label: i, id: ingSet.has(i) ? `ing-${ingSlug.get(i)}` : undefined })), nodes: [{ label: r.name, me: true }, { label: PATDESC[r.pat], href: '/food/' }] },
    { kind: 'table', role: 'ingredients', heading: '들어가는 재료', caption: '식약처 레시피 원문 분량', source: `cookrcp01:${r.seq}`, columns: ['재료', '양'], rows: r.parts.map(p => [p.name, p.amount]) },
    { kind: 'steps', heading: '만드는 순서', source: `cookrcp01:${r.seq}`, items: r.steps },
  ];
  if (n.eng != null || n.na != null) blocks.push({ kind: 'table', heading: `영양: 다른 ${PATDESC[r.pat]}와 비교`, caption: `1인분 기준. 비교값은 이 사이트에 실린 ${PATDESC[r.pat]} 전체의 중앙값(식약처 레시피로 계산)`, source: `cookrcp01:${r.seq}`,
    columns: ['성분', '이 요리', `${PATDESC[r.pat]} 중앙값`, '비교'],
    rows: [['열량(kcal)', n.eng, m.eng], ['탄수화물(g)', n.car, m.car], ['단백질(g)', n.pro, m.pro], ['지방(g)', n.fat, m.fat], ['나트륨(mg)', n.na, m.na]].filter(x => x[1] != null).map(([k, v, md]) => [k, fmt(v), fmt(md), cmp(v, md)]) });
  if (r.tip) blocks.push({ kind: 'text', heading: '덜 짜게 만드는 팁 (식약처)', source: `cookrcp01:${r.seq}`, origin: 'source', paras: [r.tip] });
  if (sims.length) blocks.push({ kind: 'table', heading: '같은 재료로 만드는 다른 요리', caption: '주재료가 겹치는 레시피 (기본양념 제외)', source: 'cookrcp01:derived', columns: ['요리', '겹치는 재료'], rows: sims.map(x => [x.o.name, x.inter.join(', ')]) });
  const rec = {
    id: `dish-${r.slug}`, type: 'dish', section: 'food', slug: r.slug,
    title: `${r.name} 만드는 법과 재료`, title_key: r.name, question: `${josa(r.name, '은', '는')} 어떻게 만드나요?`, answer,
    keywords: [r.name, ...main], unique_keys: [`cookrcp01:${r.seq}`], blocks,
    next_question: sims[0] ? `dish-${sims[0].o.slug}` : (main[0] && ingSet.has(main[0]) ? `ing-${ingSlug.get(main[0])}` : undefined),
    related: [...sims.slice(1, 3).map(x => `dish-${x.o.slug}`), ...main.filter(i => ingSet.has(i)).slice(0, 1).map(i => `ing-${ingSlug.get(i)}`)],
    brand_relation: r.pat === '국&찌개' && r.ings.some(i => BEEF.test(i)) ? 'indirect' : 'none',
    category: r.pat, status: 'draft', generated_from: `cookrcp01:${r.seq}`,
  };
  if (rec.brand_relation !== 'none') rec.cta = { label: '청효 한우곰탕 알아보기', why: '소고기로 끓인 국물 요리를 찾으셨다면' };
  fs.writeFileSync(path.join(OUT, `${rec.id}.json`), JSON.stringify(rec, null, 1)); nDish++;
}

for (const [name, rs] of ingPages) {
  const pats = {}; for (const r of rs) pats[r.pat] = (pats[r.pat] || 0) + 1;
  const patRows = Object.entries(pats).sort((a, b) => b[1] - a[1]);
  const co = new Map(); for (const r of rs) for (const i of core(r)) if (i !== name) co.set(i, (co.get(i) || 0) + 1);
  const coTop = [...co.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  const amt = r => (r.parts.find(p => norm(p.name) === name) || {}).amount || '-';
  const list = [...rs].sort((a, b) => core(b).length - core(a).length).slice(0, 15);
  const slug = ingSlug.get(name);
  const answer = `${josa(name, '은', '는')} 이 사이트의 식약처 레시피 ${recipes.length}개 중 ${rs.length}개 요리에 들어갑니다. 주로 ${PATDESC[patRows[0][0]]}에 쓰이고${coTop.length >= 2 ? `, ${coTop[0][0]}·${josa(coTop[1][0], '과', '와')} 자주 함께 쓰입니다` : ''}.`;
  const blocks = [
    { kind: 'relation', heading: '이 재료가 들어가는 요리', nodes: [{ label: name, me: true }], to: list.slice(0, 3).map(r => ({ label: r.name, id: `dish-${r.slug}` })) },
    { kind: 'table', heading: `${josa(name, '이', '가')} 들어가는 요리`, caption: `${rs.length}개 중 ${list.length}개 표시 · 양은 각 레시피 원문`, source: 'cookrcp01:derived', columns: ['요리', '종류', '이 요리에서 쓰는 양'], rows: list.map(r => [r.name, PATDESC[r.pat], amt(r)]) },
    { kind: 'table', heading: '요리 종류별로 보면', source: 'cookrcp01:derived', columns: ['종류', '요리 수'], rows: patRows.map(([p, c]) => [PATDESC[p], String(c)]) },
  ];
  if (coTop.length >= 3) blocks.push({ kind: 'table', heading: '함께 자주 쓰는 재료', caption: '같은 레시피에 함께 나온 횟수 (기본양념 제외)', source: 'cookrcp01:derived', columns: ['재료', '함께 나온 요리 수'], rows: coTop.map(([i, c]) => [i, String(c)]) });
  const rec = {
    id: `ing-${slug}`, type: 'ingredient', section: 'ingredients', slug,
    title: `${name} 들어가는 요리 ${rs.length}가지`, title_key: `재료 ${name}`, question: `${josa(name, '은', '는')} 어떤 요리에 쓰나요?`, answer,
    keywords: [name], unique_keys: [`ing:${name}`], blocks,
    next_question: `dish-${list[0].slug}`,
    related: coTop.filter(([i]) => ingSet.has(i)).slice(0, 2).map(([i]) => `ing-${ingSlug.get(i)}`),
    brand_relation: BEEF.test(name) ? 'indirect' : 'none', status: 'draft', generated_from: 'cookrcp01:derived',
  };
  if (rec.brand_relation !== 'none') rec.cta = { label: '청효 한우곰탕 알아보기', why: '한우로 끓인 곰탕의 확인된 정보' };
  fs.writeFileSync(path.join(OUT, `${rec.id}.json`), JSON.stringify(rec, null, 1)); nIng++;
}
console.log(`원천 ${src.rows.length} → 대상 종류 레시피 중 데이터 충분 ${recipes.length} → 음식 페이지 ${nDish}, 재료 페이지 ${nIng} (재료 ${ING_MIN}개 요리 이상)`);
