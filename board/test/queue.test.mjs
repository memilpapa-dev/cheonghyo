// 매일 한 건 소식: 대기열 글의 형식·말 규칙과, 하루 한 번만 올라가는지 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { QUEUE, FIXES } from '../src/queue.js';
import { publishQueued, applyFixes } from '../src/index.js';
import { boardById, riskyWords } from '../src/boards.js';
import { shouldNoindex } from '../src/lib.js';

// 광고법 단어(boards.js)에 더해, 건강 단정·후기처럼 보이는 말도 대기열 글에서는 막는다.
const EXTRA = ['건강', '효능', '몸에 좋', '보양', '기력', '피로', '후기', '손님들이', '단골', '최고의', '업계 1위'];

test('대기열: 날짜는 하나씩, 형식과 말 규칙을 지킨다', () => {
  const dates = new Set();
  for (const q of QUEUE) {
    assert.match(q.date, /^\d{4}-\d{2}-\d{2}$/, q.title);
    assert.ok(!dates.has(q.date), `같은 날짜 두 번: ${q.date}`); dates.add(q.date);
    assert.ok(boardById(q.board), `게시판 없음: ${q.board}`);
    assert.ok(q.title.length > 0 && q.title.length <= 80, q.title);
    assert.deepEqual(riskyWords(q.title + q.body), [], q.title);
    for (const w of EXTRA) assert.ok(!(q.title + q.body).includes(w), `${q.date} 금지 말: ${w}`);
    assert.equal(shouldNoindex({ ...q, status: 'published', noindex: 0 }), false, `${q.date} 본문이 짧아 검색에서 빠짐`);
  }
});

// 검수와 대표 승인을 거친 글은 지문(sha256)을 남긴다. 한 글자라도 바꾸면 다시 검수·승인받고 지문을 새로 적어야 한다.
const APPROVED = JSON.parse(readFileSync(new URL('./queue-approved.json', import.meta.url), 'utf8'));
test('대기열: 2027-01-03부터의 글은 승인받은 본문과 똑같다', () => {
  const sha = (q) => createHash('sha256').update(JSON.stringify([q.date, q.board, q.title, q.body])).digest('hex');
  const now = Object.fromEntries(QUEUE.filter((q) => q.date >= '2027-01-03').map((q) => [q.date, sha(q)]));
  assert.deepEqual(now, APPROVED);
});

function fakeDb() {
  const settings = new Map(), posts = [], logs = [];
  const stmt = (sql, a = []) => ({
    bind: (...x) => stmt(sql, x),
    first: async () => (sql.includes('FROM settings') ? (settings.has(a[0]) ? { v: settings.get(a[0]) } : null) : null),
    run: async () => {
      if (sql.startsWith('INSERT INTO posts')) { posts.push(a); return { meta: { last_row_id: posts.length } }; }
      if (sql.includes('INTO settings')) settings.set(a[0], a[1]);
      if (sql.includes('collect_log')) logs.push(a);
      return { meta: {} };
    },
  });
  return { db: { prepare: (sql) => stmt(sql) }, settings, posts, logs };
}
const at = (d) => Date.parse(d + 'T07:15:00+09:00');
const Q = [{ date: '2026-12-20', board: 'note', title: '제목', body: '가'.repeat(250) }, { date: '2026-12-21', board: 'note', title: '쉼', body: '가'.repeat(250), hold: true }];

test('그날 글을 한 번만 올리고, 두 번째 실행은 건너뛴다', async () => {
  const f = fakeDb();
  assert.equal((await publishQueued({ DB: f.db }, at('2026-12-20'), Q)).ok, true);
  await publishQueued({ DB: f.db }, at('2026-12-20'), Q);
  assert.equal(f.posts.length, 1);
  assert.equal(f.posts[0][4], 'published');
  assert.ok(f.settings.has('queue:2026-12-20'));
});
test('날짜 없는 날·hold 글·위험 단어 글은 안 올린다', async () => {
  const f = fakeDb();
  await publishQueued({ DB: f.db }, at('2026-12-19'), Q);
  await publishQueued({ DB: f.db }, at('2026-12-21'), Q);
  await publishQueued({ DB: f.db }, at('2026-12-22'), [{ date: '2026-12-22', board: 'note', title: '면역에 좋은', body: '가'.repeat(250) }]);
  assert.equal(f.posts.length, 0);
  assert.equal(f.logs.at(-1)[1], 0);
});

test('올라간 글 고치기: 그 문장이 있을 때만 한 번 바꾸고, 다른 글은 그대로 둔다', async () => {
  const f = FIXES[0], now = at('2026-12-23');
  const posts = new Map([[3, { id: 3, body: `앞 문단\n\n${f.from} 뒤 문장` }], [4, { id: 4, body: '다른 글' }]]);
  const settings = new Map([[`queue:${f.date}`, '3']]);
  let updates = 0;
  const stmt = (sql, a = []) => ({
    bind: (...x) => stmt(sql, x),
    first: async () => (sql.includes('FROM settings') ? (settings.has(a[0]) ? { v: settings.get(a[0]) } : null) : posts.get(a[0]) ?? null),
    run: async () => { if (sql.startsWith('UPDATE posts')) { updates++; posts.get(a[2]).body = a[0]; } return { meta: {} }; },
  });
  const env = { DB: { prepare: (sql) => stmt(sql) } };
  assert.equal(await applyFixes(env, now), 1);
  assert.equal(await applyFixes(env, now), 0);
  assert.equal(updates, 1);
  assert.equal(posts.get(3).body, `앞 문단\n\n${f.to} 뒤 문장`);
  assert.equal(posts.get(4).body, '다른 글');
  settings.clear();
  assert.equal(await applyFixes(env, now), 0);
});
test('고칠 문장은 대기열 글에 남아 있지 않고, 새 문장은 들어 있다', () => {
  for (const f of FIXES) {
    const q = QUEUE.find((x) => x.date === f.date);
    assert.ok(q && !q.body.includes(f.from) && q.body.includes(f.to), f.date);
    assert.deepEqual(riskyWords(f.to), []);
  }
});
