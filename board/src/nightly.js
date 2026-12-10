// 청효 브랜드 밤 검사 로봇 — 매일 03:23(한국 시간) Worker 정기 실행으로 돈다. GitHub Actions 를 쓰지 않는다.
// 켜는 법(공개일): wrangler 정기 실행에 NIGHT_CRON 을 더하고, Worker 변수 NIGHTLY_ON=1, 알림 주소 NOTIFY_URL(비밀값).
// 둘 중 하나라도 없으면 아무것도 안 한다(공개 전 안전장치).
//
// 보는 것: 쪽 열림(브랜드 쪽부터 안쪽 링크를 따라감) · 금지 표현(효능·질병) · 이력번호·원산지 표기 ·
//          소식판 noindex(검색 닫힘 동안) · /admin 403 · robots.txt·사이트맵 · 일요일엔 출처 등록부(P-01 장부의 출처) 주소 열림.
// 쪽은 Worker 안에서 바로 불러 본다(자기 주소로 바깥 요청을 돌리지 않음). 진짜 주소 한 번은 따로 열어 본다.
// 알림: 실패가 어제보다 새로 생겼거나 로봇이 실패했을 때만, 폰 알림 3줄(NOTIFY_URL 로 글 POST. ntfy 앱 주소면 그대로 됨).
import { auditPage, internalLinks, problemKey } from './audit-rules.js';
import sources from '../../data/registry/sources.json' with { type: 'json' };

export const NIGHT_CRON = '23 18 * * *'; // UTC 18:23 = 한국 03:23
const START = ['/', '/cheonghyo/', '/jiwolli/', '/story/', '/library/', '/news/'];
const MAX_PAGES = 400;
const STATE_KEY = 'nightly_last';

export const sourceUrls = () => [...new Set(Object.values(sources.sources || {}).map((s) => s.url).filter((u) => /^https?:\/\//.test(u || '')))];
const isSundayKst = (now) => new Date(now + 9 * 3600e3).getUTCDay() === 0;
const kstStamp = (now) => new Date(now + 9 * 3600e3).toISOString().replace('T', ' ').slice(5, 16);

/** 검사 한 판. handler = Worker 의 fetch(쪽을 안에서 부름). 돌려주는 값 { problems, pages, checkedSources } */
export async function runChecks(env, handler, { now = Date.now(), fetcher = fetch, sunday = isSundayKst(now) } = {}) {
  const base = (env.SITE_URL || 'https://cheonghyo.beomihub.com').replace(/\/$/, '');
  const open = String(env.SEARCH_OPEN || '') === '1';
  const ctx = { waitUntil() {}, passThroughOnException() {} };
  const get = (p, init = {}) => handler(new Request(base + p, { redirect: 'manual', ...init }), env, ctx);
  const problems = []; const add = (level, rule, path, note) => problems.push({ level, rule, path, note });

  // 1) 쪽 열림 + 쪽마다 금지 표현·이력번호·원산지·noindex
  const seen = new Set(); const queue = [...START]; let pages = 0;
  while (queue.length && seen.size < MAX_PAGES) {
    const p = queue.shift(); if (seen.has(p)) continue; seen.add(p);
    let r; try { r = await get(p); } catch (e) { add('실패', '쪽 열림', p, `오류 ${e.message}`); continue; }
    if (r.status >= 300 && r.status < 400) { const to = r.headers.get('location'); if (to) { const u = new URL(to, base); if (u.origin === base) queue.push(u.pathname); } continue; }
    if (r.status !== 200) { add('실패', '쪽 열림', p, `상태 ${r.status}`); continue; }
    if (!(r.headers.get('content-type') || '').includes('text/html')) continue;
    const html = await r.text(); pages++;
    for (const x of auditPage(p, html, { searchOpen: open })) problems.push(x);
    if (!open && !/noindex/.test(r.headers.get('x-robots-tag') || '')) add('실패', 'noindex', p, '검색 닫힘인데 X-Robots-Tag 없음');
    for (const l of internalLinks(html)) if (!seen.has(l) && !l.startsWith('/admin') && !/\.(css|js|webp|png|jpe?g|svg|ico|xml|json|txt)$/.test(l)) queue.push(l);
  }

  // 2) /admin 잠금: 쿠키·Access 없이 403
  for (const p of ['/admin', '/admin/', '/admin/probe']) {
    try { const r = await get(p); if (r.status !== 403) add('실패', '/admin 403', p, `상태 ${r.status} (403 이어야 함)`); }
    catch (e) { add('실패', '/admin 403', p, `오류 ${e.message}`); }
  }

  // 3) robots.txt·사이트맵
  try {
    const robots = await (await get('/robots.txt')).text();
    if (!open && !/Disallow:\s*\/\s*$/m.test(robots)) add('실패', 'noindex', '/robots.txt', '검색 닫힘인데 전체 차단이 아님');
    const news = await get('/news/sitemap.xml'); const xml = await news.text();
    if (news.status !== 200 || !/<urlset/.test(xml)) add('실패', '사이트맵', '/news/sitemap.xml', `상태 ${news.status}`);
    if (!open && /<loc>/.test(xml)) add('실패', '사이트맵', '/news/sitemap.xml', '검색 닫힘인데 주소가 들어 있음');
    if (open) {
      const sm = await get('/sitemap.xml');
      if (sm.status !== 200) add('실패', '사이트맵', '/sitemap.xml', `상태 ${sm.status}`);
      else for (const m of (await sm.text()).matchAll(/<loc>([^<]+)<\/loc>/g)) { const u = new URL(m[1]).pathname; if (!seen.has(u)) { const r = await get(u); if (r.status !== 200) add('실패', '사이트맵', u, `사이트맵에 있는데 상태 ${r.status}`); } }
      if (!/Sitemap:\s*\S+\/sitemap\.xml/.test(robots)) add('실패', '사이트맵', '/robots.txt', '검색 열림인데 robots.txt 에 브랜드 사이트맵(/sitemap.xml)이 없음');
    }
  } catch (e) { add('실패', '사이트맵', '/robots.txt', `오류 ${e.message}`); }

  // 4) 진짜 주소 한 번(도메인·인증서가 살아 있는지). 자기 호출이 막히는 경우가 있어 주의 단계.
  try { const r = await fetcher(base + '/', { redirect: 'manual', headers: { 'user-agent': 'cheonghyo-night-check' } }); if (r.status !== 200) add('주의', '쪽 열림', base + '/', `바깥에서 상태 ${r.status}`); }
  catch (e) { add('주의', '쪽 열림', base + '/', `바깥에서 못 엶 ${e.message}`); }

  // 5) 일요일: 출처 등록부 주소 열림(한 번 다시 시도)
  let checkedSources = null;
  if (sunday) {
    checkedSources = 0;
    for (const u of sourceUrls()) {
      checkedSources++;
      let st = 0;
      for (let i = 0; i < 2 && !(st >= 200 && st < 400); i++) { try { st = (await fetcher(u, { redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 (cheonghyo source check)' } })).status; } catch { st = 0; } }
      if (!(st >= 200 && st < 400)) add('실패', '출처 주소', u, st ? `상태 ${st}` : '연결 안 됨');
    }
  }
  return { problems, pages, checkedSources };
}

/** 어제 상태와 견줘 알림 3줄을 만든다. 알릴 게 없으면 null. */
export function compare(prev, result, now) {
  const fails = result.problems.filter((p) => p.level === '실패');
  // 출처 주소는 일요일에만 보므로, 평일엔 지난 일요일 결과를 그대로 이어 받는다
  const srcNow = result.checkedSources == null ? (prev?.sourceKeys || []) : fails.filter((p) => p.rule === '출처 주소').map(problemKey);
  const keys = [...new Set([...fails.filter((p) => p.rule !== '출처 주소').map(problemKey), ...srcNow])];
  const before = new Set(prev?.keys || []);
  const added = keys.filter((k) => !before.has(k));
  const state = { at: new Date(now).toISOString(), keys, sourceKeys: srcNow, pages: result.pages, warn: result.problems.filter((p) => p.level === '주의').length };
  if (!added.length) return { state, message: null };
  const first = added[0].split('|');
  return { state, message: [
    `청효 밤 검사 ${kstStamp(now)}: 문제 ${keys.length}건 (어제 ${before.size}건, 새로 ${added.length}건)`,
    `${first[1]} · ${first[2]} · ${first[3]}`.slice(0, 120),
    added.length > 1 ? `그 밖 ${added.length - 1}건 · 전체는 /admin/night` : `쪽 ${result.pages}개 확인 · 전체는 /admin/night`,
  ] };
}

export async function notify(env, lines, fetcher = fetch) {
  if (!env.NOTIFY_URL) { console.log('night notify (주소 없음):', lines.join(' / ')); return false; }
  const r = await fetcher(env.NOTIFY_URL, { method: 'POST', body: lines.join('\n'), headers: { Title: 'cheonghyo night check', Priority: 'high', 'content-type': 'text/plain; charset=utf-8' } });
  return r.ok;
}

/** 정기 실행에서 부르는 입구. */
export async function nightly(env, handler, { now = Date.now(), fetcher = fetch } = {}) {
  if (String(env.NIGHTLY_ON || '') !== '1') { console.log('night check: 꺼짐(NIGHTLY_ON 없음)'); return { skipped: true }; }
  let prev = null;
  try { prev = JSON.parse((await env.DB.prepare('SELECT v FROM settings WHERE k = ?').bind(STATE_KEY).first())?.v || 'null'); } catch {}
  try {
    const result = await runChecks(env, handler, { now, fetcher });
    const { state, message } = compare(prev, result, now);
    state.problems = result.problems.slice(0, 200);
    await env.DB.prepare('INSERT OR REPLACE INTO settings (k, v, updated_at) VALUES (?,?,?)').bind(STATE_KEY, JSON.stringify(state), new Date(now).toISOString()).run();
    console.log('night check', JSON.stringify({ pages: result.pages, problems: result.problems.length, new: !!message }));
    for (const p of result.problems) console.log('night problem', problemKey(p));
    if (message) await notify(env, message, fetcher);
    return { result, message };
  } catch (e) {
    console.log('night check failed', e && e.stack);
    await notify(env, [`청효 밤 검사 ${kstStamp(now)}: 로봇 실패`, String(e && e.message || e).slice(0, 120), '대시보드 Worker cheonghyo → 로그에서 확인'], fetcher).catch(() => {});
    return { error: e };
  }
}

/** /admin/night 에 보일 지난 결과(관리자만). */
export async function lastNight(env) {
  try { return JSON.parse((await env.DB.prepare('SELECT v FROM settings WHERE k = ?').bind(STATE_KEY).first())?.v || 'null'); } catch { return null; }
}
