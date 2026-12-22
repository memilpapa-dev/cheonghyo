// 직접 쓴 글(AI 초안 포함) 속 숫자를 자료 칸에 묶는다 — 범이 규약 §2.2·§2.7 "문구에 숫자를 직접 박지 않는다".
//   CONTENT_PRIVATE_DIR=/mnt/project-files/site-content/drafts node src/compose/bind-numbers.mjs [--write]
// 하는 일 (원고 파일마다):
//   1) 글 속 숫자 하나하나를 같은 쪽 자료 칸(표·비교·단계, 직접 쓴 글 제외)에서 찾는다.
//      - 칸 값과 같으면 그 칸에 묶는다            {"c":[표 제목, 행 이름, 칸 번호]}
//      - 같은 행 두 칸 / 같은 칸 두 행의 % 차이·배수와 같으면 계산식으로 묶는다 {"op":"pct"|"ratio", "a":칸, "b":칸}
//      - "넘게·가까이·약"이 붙은 어림수는 위 값 중 하나가 그 말과 맞으면 묶는다
//   2) 묶은 숫자는 글에서 {0} {1} … 자리표시로 바꾸고, 원래 글은 orig 에 남긴다(검수용).
//   3) 끝내 못 묶은 숫자가 있는 문장은 뺀다(dropped 에 이유와 함께 남김). 빈 문단·빈 상자는 지운다.
// 화면에 나갈 때는 src/lib.mjs 가 자리표시를 그때의 자료 값으로 채운다. 칸이 사라지면 그 쪽은 관문 G11 에서 막힌다.
import fs from 'node:fs'; import path from 'node:path';
import { loadRecords } from '../lib.mjs';
import { LABEL_NUM, NUM_TOKEN, numOf, cellIndex } from '../numbers.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const DIR = (process.env.CONTENT_PRIVATE_DIR || '').split(':')[0];
if (!DIR) { console.error('CONTENT_PRIVATE_DIR 필요'); process.exit(1); }
const write = process.argv.includes('--write');

// 원본(생성) 레코드만: 원고를 덧붙이기 전 자료 칸
const saved = process.env.CONTENT_PRIVATE_DIR; delete process.env.CONTENT_PRIVATE_DIR;
const base = new Map(loadRecords(ROOT).map(r => [r.id, r]));
process.env.CONTENT_PRIVATE_DIR = saved;

const dec = s => (String(s).split('.')[1] || '').length;
const near = (v, x, d) => Math.abs(Number(v.toFixed(d)) - x) < 1e-9;

function candidates(r) {
  const cells = cellIndex(r); // [{ref, v}]
  const comp = [];
  // 같은 행 두 칸, 같은 칸 두 행
  const byRow = new Map(), byCol = new Map();
  for (const c of cells) {
    const rk = c.ref[0] + '|' + c.ref[4], ck = c.ref[0] + '|' + c.ref[2] + '|' + c.ref[3];
    (byRow.get(rk) || byRow.set(rk, []).get(rk)).push(c); (byCol.get(ck) || byCol.set(ck, []).get(ck)).push(c);
  }
  for (const group of [...byRow.values(), ...byCol.values()]) for (const a of group) for (const b of group) {
    if (a === b || !b.v) continue;
    comp.push({ op: 'pct', a: a.ref, b: b.ref, v: (a.v / b.v - 1) * 100 });
    if (a.v < b.v) comp.push({ op: 'share', a: a.ref, b: b.ref, v: a.v / b.v * 100 });
    comp.push({ op: 'ratio', a: a.ref, b: b.ref, v: a.v / b.v });
    if (a.v > b.v) comp.push({ op: 'diff', a: a.ref, b: b.ref, v: a.v - b.v });
  }
  return { cells, comp };
}

function bindNumber(tok, unit, around, cand, sentence = '') {
  const x = numOf(tok), d = dec(tok);
  const approx = /넘게|이상|가까이|약\s*$|정도|안팎/.test(around);
  const pool = [];
  if (unit === '%' ) pool.push(...cand.comp.filter(c => c.op === 'share'), ...cand.comp.filter(c => c.op === 'pct').map(c => ({ ...c, v: Math.abs(c.v) })), ...cand.cells);
  else if (unit === '배') pool.push(...cand.comp.filter(c => c.op === 'ratio' && c.v >= 1), ...cand.cells);
  else pool.push(...cand.cells, ...cand.comp.filter(c => c.op === 'diff'));
  // 정확히 같은 값 — 문장에 행 이름·표 제목이 나오는 칸을 먼저 (같은 숫자가 여러 칸에 있을 때 뜻이 맞는 칸)
  const score = c => { const refs = c.ref ? [c.ref] : [c.a, c.b]; return refs.reduce((t, r) => t + (sentence.includes(String(r[1]).replace(/\(.*\)/, '').trim()) ? 2 : 0) + (sentence.includes(String(r[0])) ? 1 : 0), 0); };
  pool.sort((a, b) => score(b) - score(a));
  for (const c of pool) if ((c.ref ? c.v === x : near(c.v, x, d))) return { ...(c.ref ? { c: c.ref, d } : { op: c.op, a: c.a, b: c.b, d }), exact: true };
  // 어림수: "4배 넘게"(값 ≥ x, x+1 미만), "3배 가까이"(x*0.85 ≤ 값 < x)
  if (approx && /넘게|이상/.test(around)) for (const c of pool) if (c.v >= x && c.v < x * 1.25) return { ...(c.ref ? { c: c.ref } : { op: c.op, a: c.a, b: c.b }), floor: d, approx: 'over' };
  if (approx && /가까이/.test(around)) for (const c of pool) if (c.v < x && c.v >= x * 0.85) return { ...(c.ref ? { c: c.ref } : { op: c.op, a: c.a, b: c.b }), ceil: d, approx: 'near' };
  return null;
}

const sentences = p => p.split(/(?<=[.!?])(?!\d)\s*/).filter(Boolean).map(x => x + ' ');
let files = 0, keptS = 0, dropS = 0, nums = 0, bound = 0; const report = [];
for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.json'))) {
  const fp = path.join(DIR, f); const draft = JSON.parse(fs.readFileSync(fp, 'utf8'));
  if (!draft.patch || !base.has(draft.id)) continue;
  const src = draft.bind_version ? draft.orig_blocks : draft.blocks; // 다시 돌리면 원래 글에서 새로 묶는다
  const cand = candidates(base.get(draft.id));
  const out = []; const dropped = [];
  for (const b of src) {
    if (b.kind !== 'text') { out.push(b); continue; }
    const binds = []; const put = bd => { const k = JSON.stringify(bd); let i = binds.findIndex(x => JSON.stringify(x) === k); if (i < 0) { binds.push(bd); i = binds.length - 1; } return `{${i}}`; };
    const conv = (text, isHeading) => {
      let ok = true;
      const t = text.replace(NUM_TOKEN, (m, tok, unit, off, all) => {
        if (LABEL_NUM.test(all.slice(Math.max(0, off - 2), off + m.length + 3))) return m; // 1++등급·5월 같은 이름은 숫자 값이 아님
        nums++;
        const around = all.slice(off + m.length, off + m.length + 4) + ' ' + all.slice(Math.max(0, off - 3), off);
        const bd = bindNumber(tok, unit, around, cand, all);
        if (!bd) { ok = false; return m; }
        bound++; const { exact, ...rest } = bd; return put(rest) + (unit || '');
      });
      return { ok, t, isHeading };
    };
    const h = b.heading ? conv(b.heading, true) : { ok: true, t: b.heading };
    const paras = [];
    for (const p of b.paras || []) {
      const keep = [];
      for (const s of sentences(p)) { const c = conv(s); if (c.ok) { keep.push(c.t); keptS++; } else { dropped.push({ why: '자료 칸으로 확인 못 한 숫자', text: s.trim() }); dropS++; if (process.argv.includes('--show') && Math.random() < 0.08) console.log(draft.id.slice(0, 28).padEnd(28), s.trim().slice(0, 110)); } }
      if (keep.join('').trim()) paras.push(keep.join('').trim());
    }
    if (!paras.length) { dropped.push({ why: '문단이 모두 빠져 상자째 뺌', text: b.heading || '' }); continue; }
    out.push({ ...b, heading: h.ok ? h.t : '자료로 보면', paras, binds });
  }
  files++;
  const next = { ...draft, bind_version: 1, orig_blocks: src, blocks: out, dropped };
  report.push(`${draft.id}\t뺀 문장 ${dropped.length}`);
  if (write) fs.writeFileSync(fp, JSON.stringify(next, null, 1) + '\n');
}
console.log({ files, nums, bound, keptSentences: keptS, droppedSentences: dropS, write });
fs.mkdirSync(path.join(ROOT, 'reports'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'reports/bind-numbers.tsv'), report.join('\n') + '\n');
if (process.argv.includes('--show')) for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.json')).slice(0, 400)) { /* noop */ }
