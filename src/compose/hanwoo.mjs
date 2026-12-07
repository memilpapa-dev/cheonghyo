// 한우 부위 시세 → 부위 페이지 + 부위 비교 페이지 자동 생성
//   HANWOO_DATA=/path/to/data node src/compose/hanwoo.mjs  → content/generated/cut-hanwoo-*.json, cmp-hanwoo-*.json
// 원천(공공 CSV)은 저장소 밖에 둔다 (기본 /mnt/project-files/site-content/data). 표의 숫자는 원천 값 또는 그 사칙연산뿐이다.
//   경락가격: 2026-10 한 달, 품종(한우)·성별(암/거세)·육질등급·부위 별 (원/㎏)
//   소비자가격: 2026-05~10, 5개 부위 × 3개 등급. 자료에 단위가 없어 경락가와 견주어 100g당으로 본다(확인 필요).
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const DATA = process.env.HANWOO_DATA || '/mnt/project-files/site-content/data';
const OUT = path.join(ROOT, 'content/generated');
fs.mkdirSync(OUT, { recursive: true });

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
const read = f => parseCsv(fs.readFileSync(path.join(DATA, f), 'utf8').replace(/^﻿/, ''));

// ── 경락 ──
const auc = new Map(); // `${성별}|${등급}|${부위}` → {n, avg, wt, max, min, amt, kg}
for (const r of read('hanwoo-auction-2026-10.csv').slice(3)) {
  if (r.length < 11 || r[0] !== '한우') continue;
  auc.set(`${r[1]}|${r[2]}|${r[3]}`, { n: +r[4], avg: +r[5], wt: +r[6], max: +r[7], min: +r[8], amt: +r[9], kg: +r[10] });
}
const A = (cut, sex = '전체', gr = '전체') => auc.get(`${sex}|${gr}|${cut}`);

// ── 소비자 ──
const cons = new Map(); // 부위 → {months:[...], grades:{등급:[...]}}
{
  const rows = read('hanwoo-consumer-2026-05_10.csv');
  const months = rows[0].slice(2).map(s => s.replace(/\s/g, ''));
  for (const r of rows.slice(1)) {
    if (!r[0] || !r[0].trim()) continue;
    const c = cons.get(r[0]) || { months, grades: {} };
    c.grades[r[1].replace('등급', '')] = r.slice(2).map(Number);
    cons.set(r[0], c);
  }
  // 원자료는 최근 달이 앞이다 → 5월~10월 순으로 뒤집는다
  for (const c of cons.values()) { c.months.reverse(); for (const g of Object.keys(c.grades)) c.grades[g].reverse(); }
}

const CUTS = {
  안심: { slug: 'ansim', kind: '구이용' }, 등심: { slug: 'deungsim', kind: '구이용' }, 채끝: { slug: 'chaekkeut', kind: '구이용' },
  목심: { slug: 'moksim', kind: '구이·불고기용' }, 앞다리: { slug: 'apdari', kind: '불고기·국거리용' }, 우둔: { slug: 'udun', kind: '불고기·장조림용' },
  설도: { slug: 'seoldo', kind: '불고기·장조림용' }, 양지: { slug: 'yangji', kind: '국거리·탕용' }, 사태: { slug: 'satae', kind: '국거리·찜용' },
  갈비: { slug: 'galbi', kind: '찜·구이용' }, 특수부위: { slug: 'teuksubuwi', kind: '구이용' },
  우족: { slug: 'ujok', kind: '고음(곤국)용' }, 사골: { slug: 'sagol', kind: '고음(곤국)용' }, 꼬리: { slug: 'kkori', kind: '고음(곤국)용' }, 잡뼈: { slug: 'jappyeo', kind: '육수용' },
};
const BONE = new Set(['우족', '사골', '꼬리', '잡뼈']);
const GR = ['1++', '1+', '1', '2', '3'];
const won = n => Math.round(n).toLocaleString('ko-KR');
const pct = (a, b) => `${((a / b - 1) * 100).toFixed(1)}%`;
const share = (a, b) => `${(a / b * 100).toFixed(1)}%`;
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return w + (c >= 0xac00 && (c - 0xac00) % 28 ? a : b); };
const id = c => `cut-hanwoo-${CUTS[c].slug}`;
const cutNames = Object.keys(CUTS);
const total = A('전체');
const avgRank = [...cutNames].sort((a, b) => A(b).avg - A(a).avg);
const volRank = [...cutNames].sort((a, b) => A(b).kg - A(a).kg);

const SRC_A = 'ekape-hanwoo-auction-2026-10';
const SRC_C = 'ekape-hanwoo-consumer-2026';
const records = [];

function gradeTable(c) {
  const all = A(c);
  const rows = [];
  for (const g of GR) {
    const a = A(c, '전체', g); if (!a) continue;
    rows.push([`${g}등급`, `${won(a.avg)}원`, `${won(a.n)}마리`, share(a.kg, all.kg), `${won(a.min)}~${won(a.max)}원`]);
  }
  return rows;
}
function sexTable(c) {
  return ['거세', '암'].map(s => { const a = A(c, s); return a ? [s === '거세' ? '거세우' : '암소', `${won(a.n)}마리`, `${won(a.avg)}원`, `${a.wt}kg`, `${won(a.min)}~${won(a.max)}원`] : null; }).filter(Boolean);
}
function neighbors(c) {
  const i = avgRank.indexOf(c);
  const pick = [avgRank[i - 1], avgRank[i + 1]].filter(Boolean);
  return pick.map(n => [n, `${won(A(n).avg)}원`, `${(A(n).avg / A(c).avg).toFixed(2)}배`]);
}
function trendRows(c) {
  const t = cons.get(c); if (!t) return null;
  return t.months.map((m, i) => [m.replace('.', '년 ') + '월', ...['1++', '1+', '1'].map(g => `${won(t.grades[g][i])}원`)]);
}

for (const c of cutNames) {
  const all = A(c), o = CUTS[c];
  const rank = avgRank.indexOf(c) + 1, vr = volRank.indexOf(c) + 1;
  const top = A(c, '전체', '1++');
  const blocks = [];
  blocks.push({ kind: 'table', heading: '등급별 경락가 (2026년 10월)', caption: `전국 한우 ${c} 경락 결과. 가격은 원/㎏`, source: `${SRC_A}:derived`, origin: 'derived', columns: ['등급', '평균가', '거래 두수', '거래 중량 비중', '최저~최고'], rows: gradeTable(c) });
  blocks.push({ kind: 'table', heading: '거세우와 암소', caption: '같은 달 같은 부위의 성별 차이', source: `${SRC_A}:derived`, origin: 'derived', columns: ['구분', '거래 두수', '평균가', '평균 중량', '최저~최고'], rows: sexTable(c) });
  const tr = trendRows(c);
  if (tr) blocks.push({ kind: 'table', heading: '소비자가격 흐름 (2026년 5~10월)', caption: '월별 소비자가격(자료에 단위 표기 없음, 100g당으로 판단)', source: `${SRC_C}:derived`, origin: 'derived', columns: ['달', '1++등급', '1+등급', '1등급'], rows: tr });
  blocks.push({ kind: 'table', heading: '값이 비슷한 부위', caption: `경락 평균가 ${rank}위인 ${c}와 이웃한 부위`, source: `${SRC_A}:derived`, origin: 'derived', columns: ['부위', '평균가', `${c} 대비`], rows: neighbors(c) });
  const t = cons.get(c);
  const g1 = A(c, '전체', '1'), gp = A(c, '전체', '1+');
  const premium = g1 ? `1등급보다 ${pct(top.avg, g1.avg).replace('-', '')} ${top.avg >= g1.avg ? '비쌌' : '쌌'}습니다` : '';
  let answer = `${josa(c, '은', '는')} 2026년 10월 한우 경락 평균 ${won(all.avg)}원/㎏으로 15개 부위 중 ${rank}위입니다. `;
  answer += top && g1 ? `1++등급은 ${won(top.avg)}원으로 1등급보다 ${pct(top.avg, g1.avg).replace('-', '')} ${top.avg >= g1.avg ? '비쌌습니다' : '쌌습니다'}.` : `거래 중량은 ${vr}번째로 많았습니다.`;
  const rel = [];
  const near = avgRank[avgRank.indexOf(c) + (rank === 15 ? -1 : 1)];
  rel.push(id(near));
  records.push({
    id: id(c), type: 'cut', section: 'ingredients', slug: `hanwoo-${o.slug}`,
    title: `한우 ${c} 가격과 등급 차이 (${BONE.has(c) ? '고음·육수용' : o.kind})`, title_key: `한우 ${c}`,
    question: `한우 ${c}은 얼마이고 등급마다 얼마나 다른가요?`, answer,
    keywords: [`한우 ${c} 가격`, `${c} 등급`, `${c} 경락가`], unique_keys: [`ekape:auction:${c}`],
    blocks, related: [id(near)], brand_relation: BONE.has(c) || c === '양지' || c === '사태' ? 'indirect' : 'none',
    category: o.kind, status: 'draft', generated_from: `${SRC_A}:derived`,
  });
}

// ── 부위 비교 (사는 사람이 실제로 고민하는 짝만) ──
const PAIRS = [['양지', '사태'], ['양지', '설도'], ['사태', '설도'], ['사골', '우족'], ['사골', '잡뼈'], ['우족', '꼬리'], ['꼬리', '사골'], ['등심', '안심'], ['등심', '채끝'], ['안심', '채끝'], ['갈비', '양지'], ['앞다리', '우둔'], ['목심', '앞다리'], ['설도', '우둔'], ['갈비', '사태'], ['등심', '갈비'],
  ['안심', '설도'], ['안심', '양지'], ['안심', '갈비'], ['등심', '양지'], ['등심', '설도'], ['갈비', '설도'], ['앞다리', '양지'], ['앞다리', '사태'], ['우둔', '사태'], ['우둔', '양지'], ['목심', '사태'], ['목심', '설도'], ['앞다리', '설도'], ['채끝', '특수부위'], ['안심', '특수부위'], ['꼬리', '잡뼈'], ['우족', '잡뼈'], ['갈비', '앞다리']];
for (const [a, b] of PAIRS) {
  const x = A(a), y = A(b);
  const ax = A(a, '전체', '1++'), by = A(b, '전체', '1++'), a1 = A(a, '전체', '1'), b1 = A(b, '전체', '1');
  const rows = [
    ['평균 경락가', `${won(x.avg)}원/㎏`, `${won(y.avg)}원/㎏`],
    ['1++등급 가격', ax ? `${won(ax.avg)}원` : '-', by ? `${won(by.avg)}원` : '-'],
    ['1등급 가격', a1 ? `${won(a1.avg)}원` : '-', b1 ? `${won(b1.avg)}원` : '-'],
    ['1++와 1등급 차이', ax && a1 ? pct(ax.avg, a1.avg) : '-', by && b1 ? pct(by.avg, b1.avg) : '-'],
    ['가장 싼 거래~가장 비싼 거래', `${won(x.min)}~${won(x.max)}원`, `${won(y.min)}~${won(y.max)}원`],
    ['한 달 거래 두수', `${won(x.n)}마리`, `${won(y.n)}마리`],
    ['1++ 거래 비중(중량)', ax ? share(ax.kg, x.kg) : '-', by ? share(by.kg, y.kg) : '-'],
    ['한 마리에서 나온 평균 중량', `${x.wt}kg`, `${y.wt}kg`],
  ];
  const tA = cons.get(a), tB = cons.get(b);
  const blocks = [{ kind: 'compare', heading: '숫자로 나란히', caption: '2026년 10월 한우 경락 결과', left: a, right: b, source: `${SRC_A}:derived`, origin: 'derived', rows }];
  if (tA && tB) {
    const m = tA.months, last = m.length - 1;
    blocks.push({ kind: 'compare', heading: '소비자가격 변화 (5월→10월)', caption: '1+등급 기준, 자료에 단위 표기 없음(100g당으로 판단)', left: a, right: b, source: `${SRC_C}:derived`, origin: 'derived',
      rows: [['5월', `${won(tA.grades['1+'][0])}원`, `${won(tB.grades['1+'][0])}원`], ['10월', `${won(tA.grades['1+'][last])}원`, `${won(tB.grades['1+'][last])}원`], ['변화', pct(tA.grades['1+'][last], tA.grades['1+'][0]), pct(tB.grades['1+'][last], tB.grades['1+'][0])]] });
  }
  const ratio = x.avg / y.avg;
  const hi = ratio >= 1 ? a : b, lo = ratio >= 1 ? b : a, rr = ratio >= 1 ? ratio : 1 / ratio;
  records.push({
    id: `cmp-hanwoo-${CUTS[a].slug}-${CUTS[b].slug}`, type: 'compare', section: 'choose', slug: `hanwoo-${CUTS[a].slug}-vs-${CUTS[b].slug}`,
    title: `한우 ${a}와 ${b}, 무엇이 얼마나 다른가 (2026년 10월 시세)`, title_key: `${a} ${b} 비교`,
    question: `한우 ${a}과 ${b} 중 무엇이 싸고 어떻게 다른가요?`,
    answer: `2026년 10월 경락 평균은 ${josa(a, '이', '가')} ${won(x.avg)}원/㎏, ${josa(b, '이', '가')} ${won(y.avg)}원/㎏입니다. ${josa(hi, '이', '가')} ${lo}보다 ${rr < 1.15 ? `${((rr - 1) * 100).toFixed(1)}%` : `${rr.toFixed(1)}배`} 비쌌습니다.`,
    keywords: [`${a} ${b} 차이`, `${a} ${b} 가격`], unique_keys: [`ekape:cmp:${a}|${b}`],
    blocks, related: [id(a), id(b)], next_question: id(a), brand_relation: 'none', status: 'draft', generated_from: `${SRC_A}:derived`,
  });
}
// 비교 → 부위 페이지 되돌림 링크 (입구 링크가 없으면 고아 페이지)
const cmpFor = new Map();
for (const r of records.filter(r => r.type === 'compare')) for (const cid of r.related) if (!cmpFor.has(cid)) cmpFor.set(cid, r.id);
const cmpAll = records.filter(r => r.type === 'compare');
for (const r of records.filter(r => r.type === 'cut')) {
  const mine = cmpAll.filter(m => m.related.includes(r.id)).map(m => m.id);
  const c = cutNames.find(n => id(n) === r.id);
  const nb = [avgRank[avgRank.indexOf(c) - 1], avgRank[avgRank.indexOf(c) + 1]].filter(Boolean).map(id);
  r.next_question = mine[0];
  r.related = [...new Set([...nb, ...mine.slice(1, 4)])].filter(x => x !== r.id);
}
// 아직 어느 부위 페이지에서도 가리키지 않는 비교는 두 부위 중 링크가 적은 쪽에 붙인다
const linked = new Set(records.filter(r => r.type === 'cut').flatMap(r => [r.next_question, ...r.related]));
for (const m of cmpAll.filter(m => !linked.has(m.id))) {
  const [a, b] = m.related.map(i => records.find(r => r.id === i));
  const t = a.related.length <= b.related.length ? a : b;
  t.related.push(m.id);
}

for (const r of records) fs.writeFileSync(path.join(OUT, `${r.id}.json`), JSON.stringify(r));
console.log(`한우 시세 → 부위 페이지 ${records.filter(r => r.type === 'cut').length}, 비교 페이지 ${records.filter(r => r.type === 'compare').length}`);
