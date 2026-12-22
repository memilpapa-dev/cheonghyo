// 출시 정보 쪽이 쓰는 공공자료 일부만 뽑아 data/library/*.json 으로 저장한다 (원본 CSV는 저장소 밖 프로젝트 폴더).
//   node scripts/extract-library-data.mjs /mnt/project-files/site-content/data
import fs from 'node:fs'; import path from 'node:path';
const dir = process.argv[2] || '/mnt/project-files/site-content/data';
const out = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'data/library');
fs.mkdirSync(out, { recursive: true });
function csv(text) { const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) { const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(f); f = ''; } else if (c === '\n') { row.push(f.replace(/\r$/, '')); rows.push(row); row = []; f = ''; } else f += c; }
  if (f || row.length) { row.push(f); rows.push(row); } return rows; }
const read = n => fs.readFileSync(path.join(dir, n), 'utf8').replace(/^﻿/, '');
const num = s => (s === '' || s == null ? null : Number(String(s).replace(/,/g, '')));
// 경락가격: 품종 한우·성별 전체 행만
{ const r = csv(read('hanwoo-auction-2026-10.csv')).slice(3).filter(x => x[0] === '한우' && x[1] === '전체');
  fs.writeFileSync(path.join(out, 'auction.json'), JSON.stringify({ month: '2026-10', cols: ['heads', 'avg', 'carcass_kg', 'max', 'min', 'amount', 'weight_kg'], rows: r.map(x => ({ grade: x[2], part: x[3], v: x.slice(4, 11).map(num) })) }));
  console.log('auction', r.length); }
// 경락가격 성별(암·거세) 행: 등급 전체와 1++만 (12-16, 암소·거세우 비교 쪽)
{ const r = csv(read('hanwoo-auction-2026-10.csv')).slice(3).filter(x => x[0] === '한우' && (x[1] === '암' || x[1] === '거세') && (x[2] === '전체' || x[2] === '1++'));
  fs.writeFileSync(path.join(out, 'auction-sex.json'), JSON.stringify({ month: '2026-10', cols: ['heads', 'avg', 'carcass_kg', 'max', 'min', 'amount', 'weight_kg'], rows: r.map(x => ({ sex: x[1], grade: x[2], part: x[3], v: x.slice(4, 11).map(num) })) }));
  console.log('auction-sex', r.length); }
{ const r = csv(read('hanwoo-consumer-2026-05_10.csv')); const months = r[0].slice(2).map(s => s.replace(/\s/g, '').replace('.', '-')).reverse();
  fs.writeFileSync(path.join(out, 'consumer.json'), JSON.stringify({ months, rows: r.slice(1).map(x => ({ part: x[0], grade: x[1], v: x.slice(2).map(num).reverse() })) })); console.log('consumer', r.length - 1, months); }
// KFIC 영양
{ const r = csv(read('kfic-nutrition-20261019.csv')); const h = r[0]; const ix = k => h.indexOf(k);
  const want = x => /^(들기름|참기름|막국수|곰탕|갈비탕|냉면, 물냉면|냉면, 비빔냉면|메밀묵, 생것|양지국물|꼬리곰탕|도가니탕|잡뼈국물|우족국물, 중량3배물|들깨, 말린것|참깨, 흰깨, 말린것)$/.test(x) || /^(메밀, 도정|메밀 국수|소 부산물, 꼬리|소고기, 한우, 양지|소고기, 한우\(1\+\+등급\), 양지|소고기, 한우\(3등급\), 양지|소고기, 한우\(1등급\), 양지|소고기, 한우\(1\+등급\), 양지|사골국)/.test(x);
  const cols = { name: '식품명한글', kcal: '일반성분에너지', water: '일반성분수분', protein: '일반성분단백질', fat: '일반성분지질', carb: '일반성분탄수화물', ash: '일반성분회분', sfa: '지방산총포화', mufa: '지방산총단일불포화', pufa: '지방산총다중불포화', sodium: '무기질나트륨', refuse: '폐기율' };
  const rows = r.slice(1).filter(x => want(x[ix('식품명한글')])).map(x => Object.fromEntries(Object.entries(cols).map(([k, c]) => [k, k === 'name' ? x[ix(c)] : num(x[ix(c)])])));
  fs.writeFileSync(path.join(out, 'kfic.json'), JSON.stringify({ basis: '100g', rows })); console.log('kfic', rows.length); }
// 식약처 음식 영양
{ const r = csv(read('mfds-food-nutrition.csv')); const h = r[0]; const ix = k => h.indexOf(k);
  const want = n => /^(곰탕|갈비탕|갈비탕_소금제외|묵국_메밀묵|메밀묵 무침|냉면_열무냉면|설렁탕|꼬리곰탕|도가니탕|곰탕_우거지|막국수|비빔막국수|국수_막국수|국수_쟁반막국수|물냉면|비빔냉면|메밀묵국|메밀소바|메밀국수_온면|사골국|수육_소고기_꼬리|꼬리곰탕_당면|냉면_물냉면|냉면_비빔냉면)$/.test(n);
  const cols = { name: '식품명', basis: '영양성분함량기준량', kcal: '에너지(kcal)', water: '수분(g)', protein: '단백질(g)', fat: '지방(g)', carb: '탄수화물(g)', sodium: '나트륨(mg)', origin: '식품기원명', cat: '식품대분류명', weight: '식품중량' }; // weight: 자료에 적힌 음식 전체 양(g 또는 mL)
  const rows = r.slice(1).filter(x => want(x[ix('식품명')])).map(x => Object.fromEntries(Object.entries(cols).map(([k, c]) => [k, ['name', 'basis', 'origin', 'cat'].includes(k) ? x[ix(c)] : num(k === 'weight' ? x[ix(c)].replace(/\s*(g|ml)$/i, '') : x[ix(c)])])));
  fs.writeFileSync(path.join(out, 'mfds.json'), JSON.stringify({ rows })); console.log('mfds', rows.length, [...new Set(rows.map(x => x.origin))]); }
// 레시피
{ const all = JSON.parse(fs.readFileSync(path.resolve(out, '..', 'source/cookrcp01.json'), 'utf8')).rows; const names = ['양지해장국', '인삼갈비탕', '맑은육개장'];
  const rows = all.filter(x => names.includes(x.RCP_NM)).map(x => ({ seq: x.RCP_SEQ, name: x.RCP_NM, way: x.RCP_WAY2, pat: x.RCP_PAT2, parts: x.RCP_PARTS_DTLS, tip: x.RCP_NA_TIP, kcal: x.INFO_ENG, na: x.INFO_NA, wgt: x.INFO_WGT, steps: Array.from({ length: 20 }, (_, i) => x['MANUAL' + String(i + 1).padStart(2, '0')]).filter(Boolean) }));
  fs.writeFileSync(path.join(out, 'recipes.json'), JSON.stringify({ rows })); console.log('recipes', rows.length); }
