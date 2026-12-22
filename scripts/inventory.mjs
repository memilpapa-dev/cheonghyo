// 원천 데이터 실제 건수 확인. 이 작업 환경에서는 정부 사이트 접속이 막혀 있어
// GitHub Actions(.github/workflows/data-inventory.yml)나 운영자 PC에서 돌린다.
//   FOODSAFETY_KEY 가 없으면 식약처 공개 샘플 키로 total_count 만 확인한다.
import fs from 'node:fs'; import path from 'node:path';
const key = process.env.FOODSAFETY_KEY || 'sample';
const out = { checked_at: new Date().toISOString(), sources: {} };
async function cook() {
  const url = `http://openapi.foodsafetykorea.go.kr/api/${key}/COOKRCP01/json/1/5`;
  const j = await (await fetch(url)).json();
  const c = j.COOKRCP01 || {};
  out.sources.cookrcp01 = { total_count: Number(c.total_count), result: c.RESULT, sample_fields: Object.keys((c.row || [])[0] || {}) };
  if (key !== 'sample') {
    const rows = [];
    for (let s = 1; s <= Number(c.total_count); s += 1000) {
      const e = Math.min(s + 999, Number(c.total_count));
      const r = await (await fetch(`http://openapi.foodsafetykorea.go.kr/api/${key}/COOKRCP01/json/${s}/${e}`)).json();
      rows.push(...(r.COOKRCP01.row || []));
    }
    const day = new Date().toISOString().slice(0, 10);
    fs.mkdirSync('data/raw/cookrcp01', { recursive: true });
    fs.writeFileSync(`data/raw/cookrcp01/${day}.json`, JSON.stringify(rows));
    const kinds = rows.reduce((m, r) => ((m[r.RCP_PAT2] = (m[r.RCP_PAT2] || 0) + 1), m), {});
    const names = new Set(rows.map(r => r.RCP_NM.replace(/\s/g, '')));
    out.sources.cookrcp01 = { ...out.sources.cookrcp01, downloaded: rows.length, unique_names: names.size, by_kind: kinds,
      with_steps_3plus: rows.filter(r => Object.keys(r).filter(k => /^MANUAL\d+$/.test(k) && r[k]).length >= 3).length };
  }
}
try { await cook(); } catch (e) { out.sources.cookrcp01 = { error: String(e) }; }
// 농진청 재료 CSV / 영양 CSV: data/raw/ 에 받은 파일이 있으면 행 수와 고유 키 수를 센다
for (const [id, dir, keyCol] of [['rda-ingredients', 'data/raw/rda-ingredients', '음식품목번호'], ['kfic-nutrition', 'data/raw/nutrition', '식품코드']]) {
  if (!fs.existsSync(dir)) { out.sources[id] = { note: '파일 없음 — data.go.kr 에서 받아 넣기' }; continue; }
  const f = fs.readdirSync(dir).filter(x => x.endsWith('.csv')).sort().pop();
  if (!f) { out.sources[id] = { note: 'csv 없음' }; continue; }
  const lines = fs.readFileSync(path.join(dir, f), 'utf8').replace(/^﻿/, '').split(/\r?\n/).filter(Boolean);
  const head = lines[0].split(','); const ki = head.indexOf(keyCol);
  out.sources[id] = { file: f, rows: lines.length - 1, unique_keys: ki >= 0 ? new Set(lines.slice(1).map(l => l.split(',')[ki])).size : null, columns: head };
}
fs.mkdirSync('reports', { recursive: true });
fs.writeFileSync('reports/inventory.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
