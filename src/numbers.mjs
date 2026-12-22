// 직접 쓴 글의 숫자 자리표시 — 묶기(compose/bind-numbers.mjs)와 채우기(lib.mjs)와 관문(G11)이 함께 쓴다.

// 글 속 숫자 토큰: 1,234.5 + 붙은 단위(%·배는 계산식 후보를 고르는 데 쓴다)
export const NUM_TOKEN = /(\d+(?:,\d{3})*(?:\.\d+)?)(%|배)?/g;
// 숫자처럼 보여도 값이 아닌 이름: 1++등급, 2등급, 5월, 1인분, 100g당·100ml 기준, 3가지(목록 수는 자료가 아님 → 묶어야 함은 아님)
export const LABEL_NUM = /\d\+{1,2}|\d등급|\d+월|\d+인분|100\s*(g|ml|㎖)|\d+년/;
export const numOf = s => Number(String(s).replace(/,/g, ''));

// 쪽의 자료 칸(직접 쓴 글 제외): [{ref:[표 제목, 행 이름, 칸 번호], v, text}]
export function cellIndex(r) {
  const out = [];
  const take = (h, label, ci, text, ri) => { let k = 0; for (const m of String(text ?? '').matchAll(/\d+(?:,\d{3})*(?:\.\d+)?/g)) { if (!LABEL_NUM.test(String(text).slice(Math.max(0, m.index - 2), m.index + m[0].length + 3))) out.push({ ref: [h, label, ci, k, ri], v: numOf(m[0]), text: m[0] }); k++; } };
  for (const b of r.blocks || []) {
    if (b.origin === 'written') continue;
    const h = b.heading || b.kind;
    (b.rows || []).forEach((row, ri) => row.forEach((cell, ci) => { if (ci > 0) take(h, String(row[0]), ci, cell, ri); }));
    (b.items || []).forEach((it, i) => take(h, '#' + i, 0, it, i));
  }
  return out;
}

const fmt = (v, d) => Number(v.toFixed(d)).toLocaleString('ko-KR', { minimumFractionDigits: d, maximumFractionDigits: d });
const decOf = t => (String(t).split('.')[1] || '').length;

// 자리표시 하나의 지금 값. 칸이 없으면 null (→ 관문 G11)
export function resolveBind(r, bd) {
  const cells = cellIndex(r);
  const get = ref => cells.find(c => c.ref.join('\u0001') === ref.join('\u0001'));
  if (bd.c) { const c = get(bd.c); if (!c) return null; return bd.floor != null ? String(Math.floor(c.v)) : bd.ceil != null ? String(Math.ceil(c.v)) : fmt(c.v, bd.d ?? decOf(c.text)); }
  const a = get(bd.a), b = get(bd.b); if (!a || !b || !b.v) return null;
  let v = bd.op === 'pct' ? Math.abs((a.v / b.v - 1) * 100) : bd.op === 'diff' ? Math.abs(a.v - b.v) : bd.op === 'share' ? a.v / b.v * 100 : a.v / b.v;
  if (bd.floor != null) return String(Math.floor(v));
  if (bd.ceil != null) return String(Math.ceil(v));
  return fmt(v, bd.d ?? 1);
}

// 문단의 {0} {1}… 를 지금 값으로. 못 채운 자리표시 수를 같이 돌려준다
export function fillText(r, text, binds = []) {
  let missing = 0;
  const t = String(text ?? '').replace(/\{(\d+)\}/g, (m, i) => { const v = binds[i] ? resolveBind(r, binds[i]) : null; if (v == null) { missing++; return m; } return v; });
  return { t, missing };
}

// 관문 G11: 직접 쓴 글에 자리표시 밖 숫자 값이 남았는지(이름 숫자 제외)
export function rawNumbers(text) {
  const out = [];
  String(text ?? '').replace(/\{\d+\}/g, '◇').replace(NUM_TOKEN, (m, tok, unit, off, all) => {
    if (LABEL_NUM.test(all.slice(Math.max(0, off - 2), off + m.length + 3))) return m;
    out.push(m); return m;
  });
  return out;
}
