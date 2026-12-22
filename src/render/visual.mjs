// 시각 요소: 모두 레코드 안의 실제 데이터(표 행·단계·관계)로 그린다. 그림 파일·가짜 사진 없음.
// 블록 종류는 생성기 JSON을 바꾸지 않고(검수 해시 유지) role 또는 제목으로 알아본다.
import { esc } from '../lib.mjs';

export function roleOf(b) {
  if (b.role) return b.role;
  const h = b.heading || '';
  if (b.kind !== 'table') return b.kind;
  if (h.startsWith('영양')) return 'nutrition';
  if (h === '같은 재료로 만드는 다른 요리') return 'similar';
  if (h === '요리 종류별로 보면') return 'by_type';
  if (h === '함께 자주 쓰는 재료') return 'co';
  if (/들어가는 요리$/.test(h) && b.columns?.[0] === '요리' && b.columns.length === 3) return 'dishes';
  return 'table';
}

// 이름 → 공개 레코드 (링크용)
export function nameIndex(ctx) {
  if (ctx._names) return ctx._names;
  const dish = new Map(), ing = new Map();
  for (const r of ctx.pub.values()) {
    if (r.type === 'dish' && r.title_key) dish.set(r.title_key, r);
    if (r.type === 'ingredient' && r.keywords?.[0]) ing.set(r.keywords[0], r);
  }
  return (ctx._names = { dish, ing });
}

const num = s => { const v = parseFloat(String(s).replace(/,/g, '')); return Number.isFinite(v) ? v : null; };
const fmt = v => (Math.round(v * 10) / 10).toLocaleString('ko-KR');

// 첫 화면 숫자 칸
export function facts(r) {
  const f = [];
  const by = k => r.blocks.find(b => roleOf(b) === k);
  if (r.type === 'dish') {
    const ing = by('ingredients'), st = r.blocks.find(b => b.kind === 'steps'), nu = by('nutrition');
    if (ing) f.push(['재료', ing.rows.length, '가지']);
    if (st) f.push(['만드는 순서', st.items.length, '단계']);
    for (const row of nu?.rows || []) {
      if (row[0].startsWith('열량')) f.push(['열량 (1인분)', fmt(num(row[1])), 'kcal', 1]);
      if (row[0].startsWith('나트륨')) f.push(['나트륨 (1인분)', fmt(num(row[1])), 'mg']);
    }
  } else if (r.type === 'ingredient') {
    const bt = by('by_type'), co = by('co');
    if (bt) { f.push(['들어가는 요리', bt.rows.reduce((s, x) => s + (num(x[1]) || 0), 0), '개', 1]); f.push(['가장 많이 쓰는 곳', bt.rows[0][0], '']); }
    if (co) f.push(['자주 함께 쓰는 재료', co.rows[0][0], '']);
  }
  if (f.length < 2) return '';
  return `<ul class="facts">${f.map(([k, v, u, key]) => `<li${key ? ' class="k"' : ''}><span>${esc(k)}</span><strong>${esc(String(v))}${u ? `<small>${esc(u)}</small>` : ''}</strong></li>`).join('')}</ul>`;
}

// 표 원본 (그래프 아래 "표로 보기")
// 숫자 칸(값·가격·비율·순위)은 오른쪽 정렬·줄바꿈 금지
const isNum = c => /^[-+▲▼]?\s*[\d,.]+\s*(원|원\/㎏|㎏|kg|g|mg|kcal|%|배|건|마리|위|개|두)?(\s*\(.+\))?$/.test(String(c).trim()) || /^[\d,.]+\s*~\s*[\d,.]+/.test(String(c).trim());
// 표: 넓은 표는 좁은 폰(600px 미만)에서 행마다 카드로 쌓는다(.stack). 칸마다 열 이름(data-l)을 붙여 둔다.
export const plainTable = (b, numCols = []) => {
  const nc = i => numCols.includes(i) || (i > 0 && b.rows.length && b.rows.every(r => r[i] == null || r[i] === '' || r[i] === '-' || isNum(r[i])));
  // 5열 이상, 또는 4열인데 글자 칸이 섞이면 쌓기. 4열 이하 숫자표(월별 가격 등)는 표 그대로가 더 읽기 쉽다
  const stack = b.columns.length >= 5 || (b.columns.length === 4 && b.rows.some(r => r.slice(1).some(c => !/^[-+]?[\d,.]+\s*[%배원]?$/.test(String(c ?? '').trim()))));
  const cls = i => (nc(i) ? ' class="n"' : '');
  // 폰에서 화면이 길어지지 않게: 카드로 쌓는 표는 2줄, 그냥 표는 8줄까지만 펼치고 나머지는 접는다
  const keep = stack ? 2 : 8;
  if (!b._part && b.rows.length > keep + 1) {
    const head = plainTable({ ...b, rows: b.rows.slice(0, keep), _part: 1 }, numCols);
    const rest = plainTable({ ...b, caption: null, rows: b.rows.slice(keep), _part: 1 }, numCols);
    return `${head}<details class="more-rows"><summary>나머지 ${b.rows.length - keep}줄 더 보기</summary>${rest}</details>`;
  }
  return `<div class="tscroll${stack ? ' st' : ''}"><table${stack ? ' class="stack"' : ''}>${b.caption ? `<caption>${esc(b.caption)}</caption>` : ''}<thead><tr>${b.columns.map((c, i) => `<th scope="col"${cls(i)}>${esc(c)}</th>`).join('')}</tr></thead><tbody>${b.rows.map(r => `<tr>${r.map((c, i) => i === 0 ? `<th scope="row">${esc(c)}</th>` : `<td${cls(i)} data-l="${esc(b.columns[i] || '')}">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
};
const tv = (b, numCols) => `<details class="tv"><summary>표로 보기</summary>${plainTable(b, numCols)}</details>`;

// 많음 ▲ 빨강, 적음 ▼ 파랑 — 색과 기호를 항상 같이 (범이 규칙)
const badge = c => c === '많은 편' ? '<span class="badge up">▲ 많은 편</span>' : c === '적은 편' ? '<span class="badge dn">▼ 적은 편</span>' : c && c !== '-' ? `<span class="badge">${esc(c)}</span>` : '';

// 영양: 이 요리 vs 같은 종류 중앙값 — 같은 기준(1인분)끼리만, 성분마다 따로 눈금
export function nutritionBars(b) {
  const rows = b.rows.map(r => ({ k: r[0], v: num(r[1]), m: num(r[2]), c: r[3] })).filter(x => x.v != null && x.m != null);
  if (!rows.length) return plainTable(b, [1, 2]);
  const [, other] = b.columns;
  const mLabel = b.columns[2];
  const g = rows.map(x => {
    const max = Math.max(x.v, x.m) || 1;
    const name = x.k.replace(/\(.*\)/, ''), unit = (x.k.match(/\((.*)\)/) || [])[1] || '';
    return `<div class="bar-g" role="group" aria-label="${esc(`${name}: 이 요리 ${fmt(x.v)}${unit}, ${mLabel} ${fmt(x.m)}${unit}, ${x.c}`)}"><div class="bar-h"><span>${esc(name)}</span>${badge(x.c)}</div>
<div class="bar" aria-hidden="true"><span>이 요리</span><span class="t"><span class="f" style="width:${(x.v / max * 100).toFixed(1)}%"></span></span><b>${fmt(x.v)}${esc(unit)}</b></div>
<div class="bar m" aria-hidden="true"><span>중앙값</span><span class="t"><span class="f" style="width:${(x.m / max * 100).toFixed(1)}%"></span></span><b>${fmt(x.m)}${esc(unit)}</b></div></div>`;
  }).join('');
  return `<div class="bars"><p class="legend"><span><i style="background:var(--fg)"></i>${esc(other)}</span><span><i style="background:var(--line)"></i>${esc(mLabel)}</span></p>${g}</div><p class="note">${esc(b.caption || '')} 막대 길이는 성분마다 따로 맞췄습니다(두 값 중 큰 쪽이 끝).</p>${tv(b, [1, 2])}`;
}

// 종류별 요리 수 막대 (한 눈금)
export function countBars(b) {
  const rows = b.rows.map(r => [r[0], num(r[1]) || 0]);
  const max = Math.max(...rows.map(r => r[1])) || 1;
  return `<div class="bars">${rows.map(([k, v]) => `<div class="bar-g"><div class="bar" style="grid-template-columns:88px 1fr auto"><span style="color:var(--fg);font-weight:600">${esc(k)}</span><span class="t"><span class="f" style="width:${(v / max * 100).toFixed(1)}%"></span></span><b>${v}개</b></div></div>`).join('')}</div>${tv(b, [1])}`;
}

// 재료 궁합 지도: 가운데 재료, 둘레에 함께 쓰는 재료. 선 굵기 = 함께 나온 요리 수
export function coMap(ctx, b, me) {
  const { ing } = nameIndex(ctx);
  const rows = b.rows.slice(0, 6).map(r => ({ k: r[0], v: num(r[1]) || 0 }));
  const max = Math.max(...rows.map(r => r.v)) || 1;
  const W = 340, H = 290, cx = W / 2, cy = H / 2, rx = 118, ry = 102;
  const short = s => (s.length > 6 ? s.slice(0, 6) + '…' : s);
  let lines = '', nodes = '';
  rows.forEach((x, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / rows.length;
    const x1 = cx + rx * Math.cos(a), y1 = cy + ry * Math.sin(a);
    const w = Math.max(64, short(x.k).length * 14 + 22);
    lines += `<line class="ln" x1="${cx}" y1="${cy}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke-width="${(2 + 8 * x.v / max).toFixed(1)}"/>`;
    const inner = `<rect class="n" x="${(x1 - w / 2).toFixed(1)}" y="${(y1 - 25).toFixed(1)}" width="${w}" height="50" rx="25"/><text class="nt" x="${x1.toFixed(1)}" y="${(y1 - 2).toFixed(1)}" text-anchor="middle">${esc(short(x.k))}</text><text class="nv" x="${x1.toFixed(1)}" y="${(y1 + 13).toFixed(1)}" text-anchor="middle">${x.v}개 요리</text>`;
    const t = ing.get(x.k);
    nodes += t ? `<a href="${ctx.base}/${t.section}/${t.slug}/" aria-label="${esc(x.k)} 재료 보기">${inner}</a>` : `<g>${inner}</g>`;
  });
  const cw = Math.max(80, short(me).length * 16 + 28);
  const center = `<rect class="c" x="${cx - cw / 2}" y="${cy - 24}" width="${cw}" height="48" rx="24"/><text class="ct" x="${cx}" y="${cy + 5}" text-anchor="middle">${esc(short(me))}</text>`;
  const desc = `${me}와 함께 자주 쓰는 재료: ` + rows.map(x => `${x.k} ${x.v}개 요리`).join(', ');
  return `<div class="map"><svg viewBox="0 0 ${W} ${H}" role="group" aria-label="${esc(desc)}"><title>${esc(desc)}</title>${lines}${center}${nodes}</svg></div><p class="note">${esc(b.caption || '')} · 선이 굵을수록 함께 나온 요리가 많습니다.</p>${tv(b, [1])}`;
}

// 관계 흐름: [묶음] ↓ 요리 ↓ 종류
export function flow(ctx, b, link) {
  const node = n => {
    if (n.me) return `<span class="pill me">${esc(n.label)}</span>`;
    if (n.href) return `<a class="pill tag" href="${ctx.base}${esc(n.href)}">${esc(n.label)}</a>`;
    const u = link(n.id);
    return u ? `<a class="pill" href="${u}">${esc(n.label)}</a>` : `<span class="pill">${esc(n.label)}</span>`;
  };
  const rows = [];
  if (b.from?.length) rows.push(`<div class="row">${b.from.map(node).join('')}</div>`);
  for (const n of b.nodes || []) rows.push(`<div class="row">${node(n)}</div>`);
  if (b.to?.length) rows.push(`<div class="row">${b.to.map(node).join('')}</div>`);
  return `<div class="flow">${rows.join('<span class="down" aria-hidden="true"></span>')}</div>`;
}
