import { fillText } from './numbers.mjs';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const readJson = p => JSON.parse(fs.readFileSync(p, 'utf8'));
export const write = (p, s) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
export const hash = obj => crypto.createHash('sha256').update(JSON.stringify(obj)).digest('hex').slice(0, 16);

export function loadDir(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort().map(f => ({ ...readJson(path.join(dir, f)), _file: f }));
}

// 페이지에 실제로 보이는 본문 글자 (화면 틀 제외) — 품질 관문이 쓰는 기준
export function bodyText(r) {
  const parts = [r.title, r.answer];
  for (const b of r.blocks || []) {
    if (b.caption) parts.push(b.caption);
    if (b.paras) parts.push(...b.paras);
    if (b.items) parts.push(...b.items);
    if (b.rows) parts.push(...b.rows.map(row => row.join(' ')));
    if (b.columns) parts.push(b.columns.join(' '));
  }
  return parts.filter(Boolean).join('\n');
}

export function shingles(text, n = 4) {
  const t = text.replace(/\s+/g, '').toLowerCase();
  const set = new Set();
  for (let i = 0; i + n <= t.length; i++) set.add(t.slice(i, i + n));
  return set;
}
export function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  const [s, l] = a.size < b.size ? [a, b] : [b, a];
  for (const x of s) if (l.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

// 국어의 로마자 표기법 단순 구현 (slug 자동 생성용. 사람이 slug를 넣으면 그것을 우선)
const CHO = ['g','kk','n','d','tt','r','m','b','pp','s','ss','','j','jj','ch','k','t','p','h'];
const JUNG = ['a','ae','ya','yae','eo','e','yeo','ye','o','wa','wae','oe','yo','u','wo','we','wi','yu','eu','ui','i'];
const JONG = ['','k','k','k','n','n','n','t','l','k','m','l','l','l','p','l','m','p','p','t','t','ng','t','t','k','t','p','t'];
export function romanize(str) {
  let out = '';
  for (const ch of str) {
    const c = ch.codePointAt(0) - 0xac00;
    if (c >= 0 && c < 11172) {
      out += CHO[Math.floor(c / 588)] + JUNG[Math.floor((c % 588) / 28)] + JONG[c % 28];
    } else if (/[a-z0-9]/i.test(ch)) out += ch.toLowerCase();
    else out += '-';
  }
  return out.replace(/-+/g, '-').replace(/^-|-$/g, '');
}

// 모든 레코드를 읽는다.
//   content/records   : 공개 저장소에 올려도 되는 손글 레코드(샘플 등)
//   content/generated : 원천 데이터로 빌드 때마다 다시 만드는 페이지 (git에 올리지 않음, npm run compose)
//   content/private   : 직접 쓴 원고·AI 초안처럼 출시 전 노출되면 안 되는 레코드 (git에 올리지 않음)
// data/schedule/plan.json 의 결정(계층·공개 순번·승인)을 덮어쓴다. LAUNCH_DATE 가 있으면 순번을 날짜로 바꾼다.
export function loadRecords(root) {
  // CONTENT_PRIVATE_DIR: 저장소 밖에 둔 원고 폴더(예: 프로젝트 파일). content/private 와 같은 형식.
  const privDirs = [path.join(root, 'content/private'), ...(process.env.CONTENT_PRIVATE_DIR ? process.env.CONTENT_PRIVATE_DIR.split(':') : [])];
  const priv = privDirs.flatMap(d => loadDir(d));
  let recs = ['content/records', 'content/generated'].flatMap(d => loadDir(path.join(root, d)));
  // 원고 파일이 patch:true 이면 같은 id 레코드에 직접 쓴 블록을 덧붙인다 (생성 페이지 보강용).
  // 덧붙이는 자리: after 칸의 블록 종류 뒤 (기본 steps). 원고의 title·answer·question 이 있으면 그것으로 바꾼다.
  const patches = new Map(priv.filter(p => p.patch).map(p => [p.id, p]));
  recs = recs.map(r => {
    const p = patches.get(r.id);
    if (!p) return r;
    const blocks = [...r.blocks];
    const add = (p.blocks || []).map(b => ({ origin: 'written', ...b }));
    let at = -1; blocks.forEach((b, i) => { if (b.kind === (p.after || 'steps')) at = i; });
    blocks.splice(at < 0 ? blocks.length : at + 1, 0, ...add);
    // 직접 쓴 글의 {0} 자리표시를 지금 자료 값으로 채운다(범이 규약 §2.2). 원래 틀(tmpl)은 관문 G11 이 본다
    const filled = blocks.map(b => {
      if (b.origin !== 'written' || !b.binds) return b;
      let missing = 0; const fill = x => { const o = fillText(r, x, b.binds); missing += o.missing; return o.t; };
      return { ...b, tmpl: { heading: b.heading, paras: b.paras }, heading: b.heading ? fill(b.heading) : b.heading, paras: (b.paras || []).map(fill), bind_missing: missing };
    });
    blocks.splice(0, blocks.length, ...filled);
    const out = { ...r, blocks, drafted_by: p.drafted_by, draft_status: p.draft_status };
    for (const k of ['title', 'question', 'answer', 'next_question', 'related', 'keywords']) if (p[k]) out[k] = p[k];
    return out;
  });
  recs.push(...priv.filter(p => !p.patch));
  const planFile = path.join(root, 'data/schedule/plan.json');
  const plan = fs.existsSync(planFile) ? readJson(planFile).pages || {} : {};
  const launch = process.env.LAUNCH_DATE || (fs.existsSync(planFile) ? readJson(planFile).launch_date : null) || null;
  const addDays = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
  return recs.map(r => {
    const p = plan[r.id];
    if (!p) return r;
    const out = { ...r };
    if (p.tier != null) out.tier = p.tier;
    if (p.day != null) out.launch_day = p.day;
    if (p.status) out.status = p.status;
    if (!out.published_at && p.day != null && launch) out.published_at = addDays(launch, p.day);
    return out;
  }).filter(r => r.status !== 'rejected');
}
