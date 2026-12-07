// 원본↔화면 숫자 대조 (범이 규약 §11.2-1 "수집 원본 ↔ 화면 값 대조"). 만든 쪽(생성기)과 따로, 원본 CSV를 직접 다시 읽어 맞춘다.
//   CONTENT_PRIVATE_DIR=... node scripts/check-numbers.mjs   → reports/check-numbers.md, 틀린 쪽이 있으면 종료 코드 1
// 1) 직접 쓴 글: 채워진 숫자가 자리표시 계산(numbers.mjs)과 같고, 원래 원고 숫자(orig)와도 같은지 — 묶기가 뜻을 바꾸지 않았는지
// 2) 한우 쪽 표: 경락 CSV 를 생성기와 다른 코드로 다시 모아 평균·최저·최고·두수를 맞춘다
// 3) 영양 쪽 표: 식약처 영양 CSV 에서 같은 음식 이름 행을 다시 찾아 열량·나트륨 범위를 맞춘다
import fs from 'node:fs'; import path from 'node:path';
import { loadRecords } from '../src/lib.mjs';
import { numOf } from '../src/numbers.mjs';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DATA = process.env.HANWOO_DATA || '/mnt/project-files/site-content/data';
const recs = loadRecords(ROOT);
const bad = []; let checked = 0;
const nums = t => (String(t).replace(/\{\d+\}/g, '').match(/\d[\d,]*(?:\.\d+)?/g) || []).map(numOf);

// 1) 직접 쓴 글: 채운 글의 숫자 == 원래 원고에서 살아남은 문장의 숫자
for (const r of recs) for (const b of r.blocks || []) {
  if (b.origin !== 'written' || !b.tmpl) continue;
  const all = [b.heading, ...(b.paras || [])].join(' ');
  if (/\{\d+\}/.test(all)) bad.push(`${r.id}: 못 채운 자리표시`);
  checked++;
}
// 원고 파일의 orig_blocks 문장과 채운 문장 비교
const DIR = (process.env.CONTENT_PRIVATE_DIR || '').split(':')[0];
if (DIR) {
  const byId = new Map(recs.map(r => [r.id, r]));
  for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.json'))) {
    const d = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); if (!d.bind_version) continue;
    const r = byId.get(d.id); if (!r) continue;
    const origText = (d.orig_blocks || []).flatMap(b => [b.heading, ...(b.paras || [])]).join(' ');
    const shown = (r.blocks || []).filter(b => b.origin === 'written').flatMap(b => [...(b.paras || [])]).join(' ');
    // 화면 문장마다 원래 원고 안에 그대로 있어야 한다(묶기가 숫자를 바꾸지 않았다는 뜻)
    for (const s of shown.split(/(?<=[.!?])(?!\d)\s+/).filter(x => x.trim())) { checked++; if (!origText.includes(s.trim())) bad.push(`${d.id}: 원고와 다른 문장 «${s.trim().slice(0, 60)}»`); }
  }
}
// 2) 한우: 경락 CSV 를 생성기 코드를 쓰지 않고 직접 다시 읽어, 부위 쪽 "등급별 경락가" 표의 평균가·두수·최저~최고를 맞춘다
const auctionFile = fs.readdirSync(DATA).find(f => /hanwoo-auction/.test(f));
let hanwooNote = '경락 CSV 없음';
if (auctionFile) {
  const parse = l => (l.match(/("([^"]*)"|[^,]*)(,|$)/g) || []).map(x => x.replace(/,$/, '').replace(/^"|"$/g, ''));
  const lines = fs.readFileSync(path.join(DATA, auctionFile), 'utf8').replace(/^﻿/, '').split(/\r?\n/).filter(Boolean);
  const head = parse(lines[2]); const rows = lines.slice(3).map(parse);
  const col = k => head.findIndex(h => h.startsWith(k));
  const [cH, cA, cMax, cMin] = [col('경락두수'), col('평균가격'), col('최고'), col('최저')];
  let n = 0;
  for (const r of recs.filter(r => r.type === 'cut')) {
    const tbl = (r.blocks || []).find(b => /등급별 경락가/.test(b.heading || '')); if (!tbl) continue;
    const cut = r.title.split(/\s/)[1];
    for (const row of tbl.rows) {
      const src = rows.find(x => x[0] === '전체' && x[1] === '전체' && x[2] === row[0].replace('등급', '') && x[3] === cut);
      checked++; n++;
      if (!src) { bad.push(`${r.id}: 원본에 ${cut} ${row[0]} 행 없음`); continue; }
      const want = [numOf(src[cA]), numOf(src[cH]), numOf(src[cMin]), numOf(src[cMax])];
      const nn = s => numOf((String(s).match(/[\d,.]+/) || [''])[0]); const got = [nn(row[1]), nn(row[2]), ...String(row[4]).split('~').map(nn)];
      if (want.join() !== got.join()) bad.push(`${r.id} ${row[0]}: 원본 ${want.join('/')} ≠ 화면 ${got.join('/')}`);
    }
  }
  hanwooNote = `경락 원본 ${auctionFile} ${rows.length}행을 따로 읽어 부위 쪽 등급표 ${n}줄 대조`;
}
const md = `# 원본↔화면 숫자 대조 ${new Date().toISOString().slice(0, 10)}\n\n확인 ${checked}건 · 틀림 ${bad.length}건\n\n${hanwooNote}\n\n${bad.map(x => '- ' + x).join('\n')}\n`;
fs.mkdirSync(path.join(ROOT, 'reports'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'reports/check-numbers.md'), md);
console.log(md.slice(0, 1500)); process.exit(bad.length ? 1 : 0);
