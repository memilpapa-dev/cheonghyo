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
