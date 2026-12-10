// 밤 검사 로봇 시험: 진짜 site/ 파일을 가짜 ASSETS 로, D1 은 메모리 가짜로.
import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path';
import worker from '../src/index.js';
import { nightly, runChecks, compare, NIGHT_CRON, sourceUrls } from '../src/nightly.js';

const SITE = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../site');
function fakeAssets(patch = {}) {
  return { fetch: async (req) => {
    const p = new URL(req.url).pathname;
    if (patch[p]) return new Response(patch[p], { headers: { 'content-type': 'text/html; charset=utf-8' } });
    let f = path.join(SITE, decodeURIComponent(p)); if (p.endsWith('/')) f = path.join(f, 'index.html');
    if (!fs.existsSync(f)) return new Response(fs.readFileSync(path.join(SITE, '404.html')), { status: 404, headers: { 'content-type': 'text/html' } });
    return new Response(fs.readFileSync(f), { headers: { 'content-type': f.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream' } });
  } };
}
function fakeDb(store = new Map()) {
  const stmt = (sql, a = []) => ({
    bind: (...b) => stmt(sql, b),
    all: async () => ({ results: [] }),
    first: async () => (sql.includes('FROM settings') && store.has(a[0]) ? { v: store.get(a[0]) } : null),
    run: async () => { if (sql.startsWith('INSERT OR REPLACE INTO settings')) store.set(a[0], a[1]); return { meta: {} }; },
  });
  return { prepare: (sql) => stmt(sql), store };
}
const okFetch = async () => new Response('ok', { status: 200 });
const handler = (req, e, c) => worker.fetch(req, e, c);
const MON = Date.parse('2026-12-14T18:23:00Z'); // 한국 12/15(화) 03:23
const SUN = Date.parse('2026-12-12T18:23:00Z'); // 한국 12/13(일) 03:23

test('NIGHTLY_ON 없으면 아무것도 안 함', async () => {
  const r = await nightly({ DB: fakeDb(), ASSETS: fakeAssets() }, handler, { fetcher: okFetch });
  assert.equal(r.skipped, true);
});

test('지금 site/ + 소식판: 실패 0, 알림 없음, 상태 저장', async () => {
  const DB = fakeDb(); const sent = [];
  const env = { DB, ASSETS: fakeAssets(), NIGHTLY_ON: '1', NOTIFY_URL: 'https://ntfy.example/t' };
  const r = await nightly(env, handler, { now: MON, fetcher: async (u, o) => { if (o?.method === 'POST') sent.push(o.body); return okFetch(); } });
  // 알려진 문제 1건: 소식판 아래쪽 '문의 양식' 링크(/contact/)가 없는 쪽을 가리킴(render.js). 배포된 소식판이라 손대지 않고 보고만 함.
  const fails = r.result.problems.filter((p) => p.level === '실패' && p.path !== '/contact/');
  assert.deepEqual(fails, []);
  assert.ok(r.result.pages >= 26, '쪽 수 ' + r.result.pages);
  assert.ok(DB.store.get('nightly_last'));
  // 둘째 날: 같은 문제뿐이면 알림 없음
  await nightly(env, handler, { now: MON + 86400e3, fetcher: async (u, o) => { if (o?.method === 'POST') sent.push(o.body); return okFetch(); } });
  assert.equal(sent.length, 1, '첫날 /contact/ 한 번만 알림');
});

test('금지 표현이 새로 생기면 3줄 알림, 다음 날 같은 문제면 조용', async () => {
  const DB = fakeDb(); const sent = [];
  await nightly({ DB, ASSETS: fakeAssets(), NIGHTLY_ON: '1' }, handler, { now: MON - 86400e3, fetcher: okFetch }); // 어제(알려진 문제만)
  const bad = fs.readFileSync(path.join(SITE, 'story/index.html'), 'utf8').replace('</main>', '<p>도가니는 관절에 좋은 국물</p></main>');
  const env = { DB, ASSETS: fakeAssets({ '/story/': bad }), NIGHTLY_ON: '1', NOTIFY_URL: 'https://ntfy.example/t' };
  const f = async (u, o) => { if (o?.method === 'POST') sent.push(o.body); return okFetch(); };
  await nightly(env, handler, { now: MON, fetcher: f });
  assert.equal(sent.length, 1);
  const lines = sent[0].split('\n'); assert.equal(lines.length, 3); assert.match(lines[0], /새로 1건/); assert.match(lines[1], /금지 표현 · \/story\//);
  await nightly(env, handler, { now: MON + 86400e3, fetcher: f });
  assert.equal(sent.length, 1);
});

test('/admin 이 열리면 실패로 잡음', async () => {
  const h = async (req, e, c) => new URL(req.url).pathname.startsWith('/admin') ? new Response('open', { status: 200 }) : worker.fetch(req, e, c);
  const r = await runChecks({ DB: fakeDb(), ASSETS: fakeAssets() }, h, { now: MON, fetcher: okFetch });
  assert.ok(r.problems.some((p) => p.rule === '/admin 403'));
});

test('로봇이 죽으면 "로봇 실패" 알림', async () => {
  const sent = [];
  const DB = fakeDb(); DB.prepare = ((orig) => (sql) => sql.startsWith('INSERT OR REPLACE') ? { bind: () => ({ run: async () => { throw new Error('D1 down'); } }) } : orig(sql))(DB.prepare);
  await nightly({ DB, ASSETS: fakeAssets(), NIGHTLY_ON: '1', NOTIFY_URL: 'https://ntfy.example/t' }, handler, { now: MON, fetcher: async (u, o) => { if (o?.method === 'POST') sent.push(o.body); return okFetch(); } });
  assert.equal(sent.length, 1); assert.match(sent[0], /로봇 실패/); assert.equal(sent[0].split('\n').length, 3);
});

test('일요일: 출처 주소 확인, 평일엔 지난 결과를 이어 받음', async () => {
  assert.ok(sourceUrls().length >= 4);
  const dead = sourceUrls()[0];
  const f = async (u) => new Response('', { status: u === dead ? 404 : 200 });
  const sun = await runChecks({ DB: fakeDb(), ASSETS: fakeAssets() }, handler, { now: SUN, fetcher: f });
  assert.equal(sun.checkedSources, sourceUrls().length);
  assert.ok(sun.problems.some((p) => p.rule === '출처 주소' && p.path === dead));
  const a = compare(null, sun, SUN); assert.ok(a.message);
  const mon = await runChecks({ DB: fakeDb(), ASSETS: fakeAssets() }, handler, { now: MON, fetcher: f });
  assert.equal(mon.checkedSources, null);
  const b = compare(a.state, mon, MON); assert.equal(b.message, null); assert.equal(b.state.sourceKeys.length, 1);
});

test('정기 실행: 03:23 은 밤 검사, 07:15 는 시세 수집', async () => {
  const waits = []; const ctx = { waitUntil: (p) => waits.push(p) };
  await worker.scheduled({ cron: NIGHT_CRON }, { DB: fakeDb(), ASSETS: fakeAssets() }, ctx);
  assert.deepEqual(await waits[0], { skipped: true });
  assert.equal(NIGHT_CRON, '23 18 * * *');
});
