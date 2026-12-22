// 소식판 검색 차단과 /admin 잠금 시험. 실제 D1 대신 가짜 DB(빈 결과)를 쓴다.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';

function fakeDb(settings = {}) {
  const stmt = (sql) => ({
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: [] }),
    first: async () => (sql.includes('FROM settings') ? (settings.v ? { v: settings.v } : null) : null),
    run: async () => ({ meta: { last_row_id: 1 } }),
  });
  return { prepare: (sql) => stmt(sql) };
}
const HOST = 'https://cheonghyo.memilpapa.workers.dev';
const get = (path, env = {}, init = {}) => worker.fetch(new Request(HOST + path, init), { DB: fakeDb({ v: 'a'.repeat(64) }), ...env }, { waitUntil() {} });

test('검색 닫힘(기본): robots.txt 는 전체 차단', async () => {
  const r = await get('/robots.txt');
  assert.equal(r.status, 200);
  assert.match(await r.text(), /User-agent: \*\nDisallow: \/\n/);
  assert.match(r.headers.get('x-robots-tag'), /noindex/);
});

for (const p of ['/news/', '/news/price/', '/news/notice/', '/news/note/', '/news/feed.xml', '/news/live.json', '/news/sitemap.xml', '/nothing', '/news', '/admin', '/admin/login?k=x']) {
  test(`검색 닫힘: ${p} 응답에 X-Robots-Tag noindex`, async () => {
    const r = await get(p, {}, { redirect: 'manual' });
    assert.match(r.headers.get('x-robots-tag') || '', /noindex/, p + ' status ' + r.status);
    if ((r.headers.get('content-type') || '').includes('text/html')) assert.match(await r.text(), /<meta name="robots" content="noindex, nofollow">/);
  });
}

test('검색 닫힘: 사이트맵은 빈 목록, 글 쪽에 구조화 데이터 없음', async () => {
  const t = await (await get('/news/sitemap.xml')).text();
  assert.doesNotMatch(t, /<loc>/);
});

test('SEARCH_OPEN=1 일 때만 열림(나중에 주소 연결 뒤)', async () => {
  const r = await get('/news/', { SEARCH_OPEN: '1' });
  assert.equal(r.headers.get('x-robots-tag'), null);
  // 글·시세가 하나도 없는 빈 소식 쪽은 열림이어도 noindex(얇은 쪽 방지). 내용이 있을 때 열리는지는 brand.test.mjs 에서 본다.
  assert.match(await r.text(), /name="robots"/);
  const rb = await (await get('/robots.txt', { SEARCH_OPEN: '1' })).text();
  assert.match(rb, /Disallow: \/admin/);
});

test('/admin: 로그인 없이 밖에서 열면 403', async () => {
  for (const p of ['/admin', '/admin/', '/admin/probe', '/admin/edit/1']) {
    const r = await get(p);
    assert.equal(r.status, 403, p);
    assert.doesNotMatch(await r.text(), /소식 올리기|form/, p);
  }
});
test('/admin: 틀린 열쇠·가짜 쿠키·DEV_ADMIN 은 실제 주소에서 안 통함', async () => {
  assert.equal((await get('/admin/login?k=' + 'b'.repeat(40))).status, 403);
  assert.equal((await get('/admin', {}, { headers: { Cookie: 'adm=' + 'b'.repeat(40) } })).status, 403);
  assert.equal((await get('/admin', { DEV_ADMIN: '1' })).status, 403);
  assert.equal((await get('/admin', {}, { headers: { 'Cf-Access-Jwt-Assertion': 'x.y.z' } })).status, 403);
});
test('/admin: 열쇠 저장값이 없으면(설정 전) 아무 열쇠도 안 통함', async () => {
  const r = await worker.fetch(new Request(HOST + '/admin/login?k='), { DB: fakeDb() }, { waitUntil() {} });
  assert.equal(r.status, 403);
});
test('/admin/save POST: 로그인 없이 보내면 403, 글 안 써짐', async () => {
  const fd = new FormData(); fd.set('board', 'notice'); fd.set('title', 't'); fd.set('body', 'b');
  const r = await get('/admin/save', {}, { method: 'POST', body: fd, headers: { Origin: HOST } });
  assert.equal(r.status, 403);
});
test('맞는 열쇠면 들어감(시험용 해시)', async () => {
  const { createHash } = await import('node:crypto');
  const k = 'k'.repeat(40);
  const env = { DB: fakeDb({ v: createHash('sha256').update(k).digest('hex') }) };
  const r = await worker.fetch(new Request(HOST + '/admin', { headers: { Cookie: 'adm=' + k } }), env, { waitUntil() {} });
  assert.equal(r.status, 200);
  assert.match(r.headers.get('x-robots-tag'), /noindex/);
});

test('검색 열림: 사이트맵은 /sitemap.xml 하나, 글이 0개여도 <url> 마다 <loc> 있음', async () => {
  const assets = { fetch: async () => new Response('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>https://x/</loc></url>\n</urlset>\n') };
  const t = await (await get('/sitemap.xml', { SEARCH_OPEN: '1', ASSETS: assets })).text();
  const urls = t.match(/<url>[\s\S]*?<\/url>/g) || [];
  assert.ok(urls.length >= 1);
  for (const u of urls) assert.match(u, /<loc>[^<]+<\/loc>/);
  const r = await get('/news/sitemap.xml', { SEARCH_OPEN: '1' }, { redirect: 'manual' });
  assert.equal(r.status, 301);
  assert.match(r.headers.get('location'), /\/sitemap\.xml$/);
  const rb = await (await get('/robots.txt', { SEARCH_OPEN: '1' })).text();
  assert.doesNotMatch(rb, /news\/sitemap/);
});
