import test from 'node:test'; import assert from 'node:assert/strict';
import { detectFields, fetchDay } from '../src/prices.js';
import { toGrid, summarize, soupLine } from '../src/weather.js';

test('격자: 초월읍 = 65,123', () => assert.deepEqual(toGrid(37.3737, 127.2961), { nx: 65, ny: 123 }));
test('날씨 요약: 최저·최고·눈', () => {
  const it = (c, v, t = '0600') => ({ fcstDate: '20261208', fcstTime: t, category: c, fcstValue: String(v) });
  const w = summarize([it('TMN', -6), it('TMX', -1, '1500'), it('PTY', 3), it('SKY', 4)], '20261208');
  assert.deepEqual(w, { date: '20261208', tmn: -6, tmx: -1, sky: '눈 소식' });
  assert.match(soupLine(w), /영하/);
  assert.doesNotMatch(soupLine(w), /효능|건강|면역/);
});
test('칸 짐작', () => {
  assert.deepEqual(detectFields({ auctDate: '20261207', judgeBreedNm: '한우', gradeNm: '1++', totAuctAmt: '23,456', totAuctCnt: '120' }),
    { date: 'auctDate', breed: 'judgeBreedNm', grade: 'gradeNm', price: 'totAuctAmt', heads: 'totAuctCnt' });
  assert.equal(detectFields({ a: '1' }), null);
});
test('첫 주소 실패 → 다음 주소, 키는 기록에 안 나감', async () => {
  const KEY = 'SECRETKEY1234567890';
  const calls = [];
  const fetcher = async (u) => { calls.push(u); const ok = u.includes('cattleGrade'); return { status: 200, text: async () => ok
    ? '<response><header><resultCode>00</resultCode></header><body><items><item><judgeBreedNm>한우</judgeBreedNm><gradeNm>1++</gradeNm><totAuctAmt>23456</totAuctAmt><totAuctCnt>12</totAuctCnt></item></items></body></response>'
    : '<response><header><resultCode>99</resultCode><resultMsg>NO</resultMsg></header></response>' }; };
  const r = await fetchDay({ DATA_GO_KEY: KEY }, '20261207', fetcher);
  assert.equal(r.rows.length, 1); assert.equal(r.rows[0].label, '한우 1++등급'); assert.equal(r.rows[0].price, 23456);
  assert.ok(!r.note.includes(KEY)); assert.ok(calls.length >= 2);
});
