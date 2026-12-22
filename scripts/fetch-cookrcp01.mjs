// 식약처 조리식품 레시피(COOKRCP01) 전체 받기.
// 인증키가 있으면(FOODSAFETY_KEY) 1,000건씩, 없으면 공개 샘플 키로 5건씩 천천히(0.4초 간격) 받는다.
// 결과: data/source/cookrcp01.json (원천 그대로, 이용허락범위 제한 없음)
import fs from 'node:fs';
const key = process.env.FOODSAFETY_KEY || 'sample';
const step = key === 'sample' ? 5 : 1000;
const api = (s, e) => `http://openapi.foodsafetykorea.go.kr/api/${key}/COOKRCP01/json/${s}/${e}`;
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function get(s, e) {
  for (let t = 0; t < 4; t++) {
    try { const j = await (await fetch(api(s, e))).json(); if (j.COOKRCP01) return j.COOKRCP01; } catch {}
    await sleep(2000 * (t + 1));
  }
  throw new Error(`실패 ${s}-${e}`);
}
const first = await get(1, step);
// 인증키가 없으면 공식 샘플 5건으로 저장소 사본(data/source/cookrcp01.json)을 대조만 한다
if (key === 'sample') {
  const local = JSON.parse(fs.readFileSync('data/source/cookrcp01.json', 'utf8'));
  const bySeq = new Map(local.rows.map(r => [r.RCP_SEQ, r]));
  let ok = 0; const bad = [];
  for (const r of first.row || []) { const l = bySeq.get(r.RCP_SEQ); const same = l && ['RCP_NM', 'RCP_PARTS_DTLS', 'INFO_ENG', 'INFO_NA', 'MANUAL01'].every(k => (l[k] || '').trim() === (r[k] || '').trim()); same ? ok++ : bad.push(r.RCP_SEQ); }
  console.log(`공식 total_count=${first.total_count} 사본=${local.rows.length} · 샘플 ${(first.row || []).length}건 중 일치 ${ok}${bad.length ? ' 불일치 ' + bad.join(',') : ''}`);
  process.exit(bad.length || Number(first.total_count) !== local.rows.length ? 1 : 0);
}
const total = Number(first.total_count);
const rows = [...(first.row || [])];
for (let s = 1 + step; s <= total; s += step) {
  const c = await get(s, Math.min(s + step - 1, total));
  rows.push(...(c.row || []));
  if (key === 'sample') await sleep(400);
}
const seqs = new Set(rows.map(r => r.RCP_SEQ));
console.log(`total_count=${total} 받은 행=${rows.length} 고유 RCP_SEQ=${seqs.size}`);
if (rows.length < total * 0.98) { console.error('받은 행이 총 건수보다 적음 — 저장하지 않음'); process.exit(1); }
fs.mkdirSync('data/source', { recursive: true });
fs.writeFileSync('data/source/cookrcp01.json', JSON.stringify({ fetched_at: new Date().toISOString(), total_count: total, key_type: key === 'sample' ? 'sample' : 'personal', rows }, null, 0));
