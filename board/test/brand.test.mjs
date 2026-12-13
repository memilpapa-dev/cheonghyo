// 소식판 손님 쪽이 브랜드 사이트 틀(머리·메뉴·바닥)로 나오는지, 빈 소식이 손님에게 '준비 중'으로 보이지 않는지 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import worker from '../src/index.js';
import { fillTemplate } from '../src/brand.js';

const SITE_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../site');
const ASSETS = { fetch: async (req) => {
  let p = new URL(req.url).pathname; if (p.endsWith('/')) p += 'index.html';
  const f = path.join(SITE_DIR, p);
  if (!fs.existsSync(f)) return new Response('nf', { status: 404 });
  return new Response(fs.readFileSync(f), { headers: { 'content-type': f.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream' } });
} };
function fakeDb({ posts = [], prices = [] } = {}) {
  const stmt = (sql, a = []) => ({
    bind: (...x) => stmt(sql, x),
    all: async () => ({ results: sql.includes('GROUP BY board') ? Object.entries(posts.reduce((m, p) => ((m[p.board] = (m[p.board] || 0) + 1), m), {})).map(([board, n]) => ({ board, n }))
      : sql.includes('FROM posts') ? posts.filter((p) => !sql.includes('board = ?') || a.includes(p.board)) : sql.includes('DISTINCT survey_date') ? prices.map((x) => ({ survey_date: x.survey_date })) : sql.includes('FROM prices') ? prices : [] }),
    first: async () => (sql.includes('FROM prices') ? prices[0] || null : sql.includes('FROM posts') ? posts.find((p) => a.includes(p.id)) || null : null),
    run: async () => ({ meta: {} }),
  });
  return { prepare: (sql) => stmt(sql) };
}
// 모듈 안 1분 기억을 피하려고 시험마다 새로 불러온다
const fresh = async () => (await import('../src/index.js?' + Math.random())).default;
const H = 'https://cheonghyo.beomihub.com';
const get = async (p, db, extra = {}) => (await fresh()).fetch(new Request(H + p), { DB: db, ASSETS, SEARCH_OPEN: '1', SITE_URL: H, ...extra }, { waitUntil() {} });

const hasTpl = fs.existsSync(path.join(SITE_DIR, 'assets/brand/news.tpl'));

test('틀 채우기: 자리표가 남지 않고 글자는 이스케이프', () => {
  const out = fillTemplate('<title>@@TITLE@@ | X</title><link rel="canonical" href="https://a@@PATH@@">@@HEAD@@</head><main>@@BODY@@</main>', { title: '<b>', path: '/news/', body: '$& ok', noindex: true });
  assert.doesNotMatch(out, /@@/);
  assert.match(out, /&lt;b&gt;/);
  assert.match(out, /\$& ok/);
  assert.doesNotMatch(out, /canonical/);
  assert.match(out, /noindex/);
});

test('빈 소식판: 브랜드 머리·바닥, 준비 중 문구 없음, noindex', { skip: !hasTpl }, async () => {
  const t = await (await get('/news/', fakeDb())).text();
  assert.match(t, /class="wordmark"/);
  assert.match(t, /<footer>/);
  assert.match(t, /assets\/brand\/brand\.css/);
  assert.doesNotMatch(t, /준비하고 있습니다|아직 올라온 글이 없습니다|--bg:#F4F6F9/);
  assert.match(t, /name="robots" content="noindex/);
  assert.doesNotMatch(t, /@@/);
});

test('빈 소식판이면 브랜드 쪽의 소식 링크를 빼고 홈 빠른 메뉴는 대표 인사로', { skip: !hasTpl }, async () => {
  const lib = await (await get('/library/', fakeDb())).text();
  assert.doesNotMatch(lib, /id="news"|\/news\/"/);
  const home = await (await get('/', fakeDb())).text();
  assert.doesNotMatch(home, /\/news\/"/);
  assert.match(home, /href="\/story\/"><span><small>STORY<\/small>/);
});

test('글이 있으면: 목록이 나오고 소식 링크가 살아 있고 검색에 열림', { skip: !hasTpl }, async () => {
  const post = { id: 7, board: 'notice', slug: '휴무', title: '설 연휴 휴무 안내', body: '가'.repeat(300), status: 'published', noindex: 0, publish_at: '2026-12-01T00:00:00Z', updated_at: '2026-12-01T00:00:00Z' };
  const db = fakeDb({ posts: [post] });
  const t = await (await get('/news/', db)).text();
  assert.match(t, /설 연휴 휴무 안내/);
  assert.doesNotMatch(t, /name="robots"/);
  assert.match(t, /<link rel="canonical" href="https:\/\/cheonghyo\.beomihub\.com\/news\/">/);
  const lib = await (await get('/library/', db)).text();
  assert.match(lib, /\/news\/"/);
  const one = await (await get('/news/notice/7-휴무/', db)).text();
  assert.match(one, /class="wordmark"/);
  assert.match(one, /<h1 class="qh">설 연휴 휴무 안내<\/h1>/);
});

test('틀 파일은 직접 열면 404', { skip: !hasTpl }, async () => {
  assert.equal((await get('/assets/brand/news.tpl', fakeDb())).status, 404);
});
