// 고유 가치 측정 (G4·G8·G9·G10의 재료)
// 글자 수가 아니라 "이 페이지에만 있는 내용"을 잰다.
//   source   : 원천 문장·표를 그대로 옮긴 것 (예: 식약처 레시피 재료표·조리 단계·팁)
//   template : 여러 페이지에 같은 모양으로 반복되는 문장 (이름·숫자만 바뀌는 틀 문장, 같은 표 설명)
//   unique   : 나머지 = 결합·계산한 데이터와 직접 쓴 글 중 틀이 아닌 것
// 블록의 origin 칸을 우선 쓰고, 없으면 source 값으로 추정한다.
//   origin 'source'  | source 가 'xxx:derived' 가 아닌 데이터 블록
//   origin 'derived' | source 가 'xxx:derived'
//   origin 'written' | 출처 없는 text 블록
import { GATE } from '../config.mjs';

const clean = s => String(s ?? '').replace(/\s+/g, '');
const len = s => clean(s).length;

export function blockOrigin(b) {
  if (b.origin) return b.origin;
  if (b.source) return /:derived$/.test(b.source) ? 'derived' : 'source';
  return 'written';
}

// 페이지에 보이는 글 조각 [{text, origin, kind}] (화면 틀 제외)
export function pieces(r) {
  const out = [];
  out.push({ text: r.title, origin: 'written', kind: 'title' });
  out.push({ text: r.answer, origin: 'written', kind: 'sentence' });
  for (const b of r.blocks || []) {
    const o = blockOrigin(b);
    if (b.caption) out.push({ text: b.caption, origin: 'written', kind: 'sentence' });
    for (const p of b.paras || []) out.push({ text: p, origin: o, kind: 'sentence' });
    for (const it of b.items || []) out.push({ text: it, origin: o, kind: 'sentence' });
    for (const row of b.rows || []) out.push({ text: row.join(' '), origin: o, kind: 'cell' });
  }
  return out.filter(p => clean(p.text));
}

// 이 페이지 고유의 이름들(음식명·재료명·표 첫 칸·키워드)을 ○로, 숫자를 #로 바꾼 "문장 모양"
function shapeOf(text, terms) {
  let s = String(text);
  for (const t of terms) if (t.length >= 1) s = s.split(t).join('○');
  return s.replace(/[0-9]+([.,][0-9]+)?/g, '#').replace(/○+/g, '○').replace(/\s+/g, ' ').trim();
}
function termsOf(r) {
  const set = new Set([r.title_key, ...(r.keywords || [])].filter(Boolean).map(String));
  for (const b of r.blocks || []) {
    for (const row of b.rows || []) if (row[0]) set.add(String(row[0]));
    for (const n of [...(b.nodes || []), ...(b.from || []), ...(b.to || [])]) if (n && n.label) set.add(String(n.label));
  }
  return [...set].filter(t => t.length >= 1).sort((a, b) => b.length - a.length);
}

// 전체 레코드를 보고 페이지별 측정값을 낸다.
export function measureValue(records) {
  const shapeCount = new Map();
  const perRec = new Map();
  for (const r of records) {
    const terms = termsOf(r);
    const ps = pieces(r).map(p => ({ ...p, shape: p.kind === 'cell' ? null : shapeOf(p.text, terms) }));
    const seen = new Set();
    for (const p of ps) if (p.shape && !seen.has(p.shape)) { seen.add(p.shape); shapeCount.set(p.shape, (shapeCount.get(p.shape) || 0) + 1); }
    perRec.set(r.id, ps);
  }
  const titleShape = new Map();
  for (const r of records) {
    const s = shapeOf(r.title || '', [r.title_key, ...(r.keywords || [])].filter(Boolean).sort((a, b) => b.length - a.length));
    titleShape.set(r.id, s);
  }
  const titleCount = new Map();
  for (const r of records) { const k = `${r.type}|${titleShape.get(r.id)}`; titleCount.set(k, (titleCount.get(k) || 0) + 1); }
  const typeCount = records.reduce((m, r) => ((m[r.type] = (m[r.type] || 0) + 1), m), {});

  const out = new Map();
  for (const r of records) {
    let total = 0, source = 0, template = 0, unique = 0, written = 0;
    for (const p of perRec.get(r.id)) {
      const n = len(p.text);
      total += n;
      if (p.origin === 'source') { source += n; continue; }
      if (p.kind !== 'cell' && (p.kind === 'title' || shapeCount.get(p.shape) >= GATE.templateMinPages)) { template += n; continue; }
      unique += n;
      if (p.origin === 'written' && p.kind !== 'cell') written += n;
    }
    const tKey = `${r.type}|${titleShape.get(r.id)}`;
    out.set(r.id, {
      total, source, template, unique, written,
      sourceShare: total ? source / total : 0,
      templateShare: total ? template / total : 0,
      titleShape: titleShape.get(r.id),
      titleShapeShare: typeCount[r.type] >= GATE.titleShapeMinPages ? titleCount.get(tKey) / typeCount[r.type] : 0,
    });
  }
  return out;
}

// 들어오는 링크 수: 다른 상세 페이지가 다음 질문·이어서 보기·관계도로 이 페이지를 가리키는 수
export function inboundLinks(records) {
  const ids = new Set(records.map(r => r.id));
  const inbound = new Map(records.map(r => [r.id, new Set()]));
  for (const r of records) {
    const targets = new Set([r.next_question, ...(r.related || [])]);
    for (const b of r.blocks || []) for (const n of [...(b.nodes || []), ...(b.from || []), ...(b.to || [])]) if (n && n.id) targets.add(n.id);
    for (const t of targets) if (t && t !== r.id && ids.has(t)) inbound.get(t).add(r.id);
  }
  return new Map([...inbound].map(([k, v]) => [k, v.size]));
}
