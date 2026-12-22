// 청효 소식판 Worker: 손님은 읽기만, 대표만 /admin 에서 글을 쓴다. 공개 글쓰기·댓글 없음.
import { fetchWeather, soupLine, STORE } from './weather.js';
import { BOARDS, boardById, riskyWords } from './boards.js';
import { esc, slugify, paragraphs, shouldNoindex, kst, kstDate, postPath, summary, change } from './lib.js';
import { adminEmail, sameOrigin, tokenOk, setting } from './auth.js';
import { fetchDay, SOURCE_NAME } from './prices.js';
import { QUEUE, FIXES } from './queue.js';

// 인증키: Worker 비밀값이 있으면 그것, 없으면 D1 settings(data_go_key). 화면·로그에는 나가지 않는다.
async function withKey(env) {
  if (env.DATA_GO_KEY) return env;
  const k = await setting(env, 'data_go_key');
  return k ? { ...env, DATA_GO_KEY: k } : env;
}
import { page as renderPage, html } from './render.js';
import { brandPage, head, emptyNote, boardTabs, TPL_PATH, hideNewsLinks } from './brand.js';

// 요청마다 정해지는 검색 닫힘 여부(Worker 는 요청 하나씩 처리하므로 fetch 시작에서 정한다).
let CLOSED = true;
const page = (o) => renderPage(CLOSED ? { ...o, noindex: true, jsonld: null } : o);
// 손님 쪽: 브랜드 사이트와 같은 틀
const bpage = (env, o) => brandPage(env, CLOSED ? { ...o, noindex: true, jsonld: null } : o);

/** 소식판에 보여 줄 것이 있는지(공개 글 또는 시세). 1분 동안 기억한다. 없으면 브랜드 쪽의 소식 링크를 뺀다. */
let newsState = null; let newsAt = 0;
async function newsHas(env) {
  if (newsState && Date.now() - newsAt < 60e3) return newsState;
  const st = { boards: new Set(), prices: false };
  try {
    const rows = (await env.DB.prepare(`SELECT board, COUNT(*) AS n FROM posts WHERE ${PUBLISHED} GROUP BY board`).bind(nowIso()).all()).results || [];
    for (const r of rows) if (r.n > 0) st.boards.add(r.board);
    st.prices = !!(await env.DB.prepare('SELECT 1 AS x FROM prices LIMIT 1').first());
  } catch { /* 표가 없거나 오류면 '없음'으로 본다 */ }
  if (st.prices) st.boards.add('price');
  st.any = st.boards.size > 0;
  newsState = st; newsAt = Date.now();
  return st;
}
const shownBoards = (st) => BOARDS.filter((b) => st.boards.has(b.id));

/** 브랜드 정적 쪽(ASSETS)의 소식 링크: 보여 줄 소식이 없으면 data-news="hide" 는 빼고, "swap"(홈 빠른 메뉴)은 대표 인사로 바꾼다. */
async function withNewsLinks(env, res) {
  const ct = res.headers.get('content-type') || '';
  if (!ct.includes('text/html') || res.status !== 200 && res.status !== 404) return res;
  const st = await newsHas(env);
  if (st.any) return res;
  const out = hideNewsLinks(await res.text());
  const h = new Headers(res.headers); h.delete('content-length'); h.delete('etag');
  return new Response(out, { status: res.status, headers: h });
}

/** 검색 공개 스위치. 기본은 닫힘(대표 결정 12-09: 주소 연결 전까지 소식판 전체를 검색에서 뺀다).
 *  Worker 변수 SEARCH_OPEN=1 을 넣어야만 열린다. 닫혀 있으면: 모든 응답에 X-Robots-Tag, 모든 쪽에 meta noindex,
 *  robots.txt 는 Disallow: /, 사이트맵은 빈 목록, 구조화 데이터·IndexNow 알림 없음. */
export const searchOpen = (env) => String(env.SEARCH_OPEN || '') === '1';
const ROBOTS_CLOSED = 'User-agent: *\nDisallow: /\n';

const SITE = (env, req) => (env.SITE_URL || new URL(req.url).origin).replace(/\/$/, '');
const nowIso = () => new Date().toISOString();
const notFound = () => html(page({ title: '찾을 수 없음', noindex: true, body: '<h1>찾을 수 없는 글입니다</h1><p><a href="/news/">소식판으로</a></p>' }), 404);
const notFoundPublic = async (env, path = '/news/') => html(await bpage(env, { title: '찾을 수 없는 소식', path, noindex: true, body: `${head('Journal', '찾을 수 없는 소식', '주소가 바뀌었거나 내려간 글입니다.')}<section class="journal shell"><div class="cta-row"><a class="btn sub" href="/news/">소식 전체<i>→</i></a><a class="btn sub" href="/">홈으로<i>→</i></a></div></section>` }), 404);
const PUBLISHED = `status='published' AND publish_at <= ?`;

async function latest(env, board, limit = 20, before = null) {
  const args = [nowIso()];
  let sql = `SELECT id, board, slug, title, body, publish_at, noindex, status FROM posts WHERE ${PUBLISHED}`;
  if (board) { sql += ' AND board = ?'; args.push(board); }
  if (before) { sql += ' AND publish_at < ?'; args.push(before); }
  sql += ' ORDER BY publish_at DESC LIMIT ?'; args.push(limit);
  return (await env.DB.prepare(sql).bind(...args).all()).results || [];
}

function listHtml(posts, title = '최근 글') {
  if (!posts.length) return '';
  return `<section class="shell"><div class="cat-group"><h2>${esc(title)}</h2><ul class="cat">${posts.map((p, i) => `<li><a href="${postPath(p)}"><span class="n">${String(i + 1).padStart(2, '0')}</span><b>${esc(p.title)}</b><small>${esc(boardById(p.board)?.name || '')} · ${kst(p.publish_at, false)} · ${esc(summary(p.body, 60))}</small></a></li>`).join('')}</ul></div></section>`;
}

async function weatherBlock(env) {
  let w = null; try { w = JSON.parse(await setting(env, 'weather_today') || 'null'); } catch {}
  const today = kstDate(Date.now(), 0).replace(/-/g, '');
  if (!w || w.date !== today) return '';
  const line = soupLine(w);
  return `<section class="shell"><div class="cat-group"><h2>오늘 국물 날씨</h2><p>${esc(STORE.name)} · 오늘 최저 ${esc(w.tmn)}° · 최고 ${esc(w.tmx)}° · ${esc(w.sky)}</p>${line ? `<p>${esc(line)}</p>` : ''}<p class="d">기상청 단기예보(새벽 2시 발표) 기준</p></div></section>`;
}

// 시세가 아직 없으면 아무것도 그리지 않는다('준비 중' 빈 칸을 손님에게 보이지 않기).
async function priceBlock(env) {
  const days = (await env.DB.prepare('SELECT DISTINCT survey_date FROM prices ORDER BY survey_date DESC LIMIT 2').all()).results || [];
  if (!days.length) return '';
  const [d0, d1] = days.map((r) => r.survey_date);
  const rows = (await env.DB.prepare('SELECT a.label, a.price, a.heads, b.price AS prev FROM prices a LEFT JOIN prices b ON b.series = a.series AND b.survey_date = ? WHERE a.survey_date = ? ORDER BY a.price DESC').bind(d1 || '', d0).all()).results || [];
  return `<section class="shell"><div class="cat-group"><h2>오늘의 한우 시세</h2><p class="d">${esc(d0)} 경매 기준 · 원/kg(도체) · 출처 ${esc(SOURCE_NAME)}</p><div class="tbl"><table><thead><tr><th>구분</th><th>경락 평균</th><th>전 거래일 대비</th></tr></thead><tbody>${rows.map((r) => { const c = change(r.price, r.prev); return `<tr><td>${esc(r.label)}</td><td>${r.price.toLocaleString('ko-KR')}원</td><td>${esc(c.text)}</td></tr>`; }).join('')}</tbody></table></div><p class="d">경락가격은 도매(경매) 값이라 정육점·마트 소비자가격과 다릅니다.</p></div></section>`;
}

async function boardPage(env, req, b) {
  const st = await newsHas(env);
  const posts = await latest(env, b.id, 30);
  const top = b.id === 'price' ? await priceBlock(env) : '';
  const list = listHtml(posts, '글');
  const body = `${head('Journal', b.name, b.lead)}${boardTabs(shownBoards(st), b.id)}${top}${list}${!top && !list ? emptyNote('이 분류에는 아직 올라온 글이 없습니다.') : ''}`;
  // 내용이 없는 분류 쪽은 검색에 내지 않는다(얇은 쪽 방지)
  return html(await bpage(env, { title: `${b.name} | 소식`, description: b.lead, path: `/news/${b.id}/`, canonical: `${SITE(env, req)}/news/${b.id}/`, noindex: !top && !list, body }), 200, { 'cache-control': 'public, max-age=60' });
}

async function postPage(env, req, b, id) {
  const p = await env.DB.prepare(`SELECT * FROM posts WHERE id = ? AND board = ? AND ${PUBLISHED}`).bind(id, b.id, nowIso()).first();
  if (!p) return notFoundPublic(env, new URL(req.url).pathname);
  const want = postPath(p);
  let got = new URL(req.url).pathname;
  try { got = decodeURIComponent(got); } catch { /* 잘못된 주소는 아래에서 바로잡는다 */ }
  if (got !== want) return Response.redirect(SITE(env, req) + encodeURI(want), 301);
  const media = (await env.DB.prepare('SELECT key, alt, width, height FROM media WHERE post_id = ? ORDER BY ord').bind(p.id).all()).results || [];
  const url = SITE(env, req) + want;
  const noindex = shouldNoindex(p);
  const figs = media.map((m) => `<figure><img src="/media/${esc(m.key)}" alt="${esc(m.alt)}" ${m.width ? `width="${m.width}" height="${m.height}"` : ''} loading="lazy"></figure>`).join('');
  const jsonld = noindex ? null : { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, datePublished: p.publish_at, dateModified: p.updated_at, mainEntityOfPage: url, author: { '@type': 'Organization', '@id': `${SITE(env, req)}/#org`, name: '지월리 메밀향 & 청효 한우곰탕', url: `${SITE(env, req)}/` }, publisher: { '@type': 'Organization', '@id': `${SITE(env, req)}/#org`, name: '지월리 메밀향 & 청효 한우곰탕', url: `${SITE(env, req)}/` }, ...(media[0] ? { image: `${SITE(env, req)}/media/${media[0].key}` } : {}) };
  const body = `<article><p class="crumb"><a href="/news/">소식</a> / <a href="/news/${b.id}/">${esc(b.name)}</a> · ${kst(p.publish_at, false)}</p><h1 class="qh">${esc(p.title)}</h1>${figs}${paragraphs(p.body)}${p.updated_at > p.publish_at ? `<p class="src">고친 때: ${kst(p.updated_at)}</p>` : ''}<div class="cta-row"><a class="btn sub" href="/news/">소식 전체<i>→</i></a></div></article>`;
  return html(await bpage(env, { title: p.title, description: summary(p.body), path: want, canonical: url, noindex, body, jsonld }), 200, { 'cache-control': 'public, max-age=60' });
}

// 소식 쪽 주소 목록(<url> 줄). 글·시세가 하나도 없으면 빈 배열.
async function newsUrls(env, req) {
  const site = SITE(env, req);
  const rows = (await env.DB.prepare(`SELECT id, board, slug, body, status, noindex, publish_at, updated_at FROM posts WHERE ${PUBLISHED} ORDER BY publish_at DESC LIMIT 5000`).bind(nowIso()).all()).results || [];
  const st = await newsHas(env); // 내용 있는 쪽만(빈 소식 쪽은 noindex 라 사이트맵에서도 뺀다)
  const urls = (st.any ? [`${site}/news/`, ...shownBoards(st).map((b) => `${site}/news/${b.id}/`)] : []).map((u) => `<url><loc>${esc(u)}</loc></url>`);
  for (const p of rows) if (!shouldNoindex(p)) urls.push(`<url><loc>${esc(site + postPath(p))}</loc><lastmod>${esc(p.updated_at.slice(0, 10))}</lastmod></url>`);
  return urls;
}

/* 사이트맵은 /sitemap.xml 하나. 빌드가 만든 정적 사이트맵(브랜드·자료실)에 소식 주소를 덧붙인다.
 * 예전 /news/sitemap.xml 은 글이 0개일 때 <url> 없는 빈 urlset 이 되어 Search Console 이 "필수 태그 누락"으로 봤다(12-13) → /sitemap.xml 로 보낸다. */
async function sitemap(env, req) {
  if (!searchOpen(env)) return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>', { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'no-store' } });
  const base = env.ASSETS ? await env.ASSETS.fetch(new Request(new URL('/sitemap.xml', req.url))) : null;
  const xml = base && base.ok ? await base.text() : '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n</urlset>\n';
  const extra = await newsUrls(env, req);
  return new Response(xml.replace('</urlset>', extra.map((u) => u + '\n').join('') + '</urlset>'), { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=300' } });
}

async function feed(env, req) {
  const site = SITE(env, req);
  const rows = (await latest(env, null, 30)).filter((p) => !shouldNoindex(p));
  const items = rows.map((p) => `<item><title>${esc(p.title)}</title><link>${esc(site + postPath(p))}</link><guid>${esc(site + postPath(p))}</guid><pubDate>${new Date(p.publish_at).toUTCString()}</pubDate><description>${esc(summary(p.body, 200))}</description></item>`).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>청효 소식판</title><link>${esc(site)}/news/</link><description>지월리 메밀향과 청효 한우곰탕 소식</description>${items}</channel></rss>`, { headers: { 'content-type': 'application/rss+xml; charset=utf-8' } });
}

/** 새 글이 공개되면 네이버·빙에 바로 알림(IndexNow). 실제 도메인이 정해진 뒤에만 보낸다. */
async function indexNow(env, urls) {
  if (!searchOpen(env)) return;
  const site = String(env.SITE_URL || '');
  if (!env.INDEXNOW_KEY || !site.startsWith('https://') || site.includes('workers.dev') || !urls.length) return;
  const host = new URL(site).host;
  const body = JSON.stringify({ host, key: env.INDEXNOW_KEY, keyLocation: `${site}/${env.INDEXNOW_KEY}.txt`, urlList: urls });
  await Promise.allSettled(['https://searchadvisor.naver.com/indexnow', 'https://api.indexnow.org/indexnow'].map((u) => fetch(u, { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body })));
}

/* ---------------- 관리자 ---------------- */
function adminForm(post = null, warn = []) {
  const p = post || { board: 'notice', title: '', body: '', status: 'published', noindex: 0 };
  const opts = BOARDS.map((b) => `<option value="${b.id}"${p.board === b.id ? ' selected' : ''}>${esc(b.name)}</option>`).join('');
  return `<form method="post" action="/admin/save" enctype="multipart/form-data" id="pf">
${p.id ? `<input type="hidden" name="id" value="${p.id}">` : ''}
<label for="board">게시판</label><select id="board" name="board">${opts}</select>
<label for="title">제목</label><input id="title" name="title" required maxlength="80" value="${esc(p.title)}">
<label for="body">본문 (빈 줄 = 문단 나눔)</label><textarea id="body" name="body" required maxlength="8000">${esc(p.body)}</textarea>
<label for="photos">사진 (3장까지, 위치 정보는 지워서 올립니다)</label><input id="photos" type="file" accept="image/*" multiple>
<label for="publish_at">예약 시각 (비우면 바로 공개)</label><input id="publish_at" name="publish_at" type="datetime-local">
<div class="row"><input id="draft" type="checkbox" name="draft"${p.status === 'draft' ? ' checked' : ''}><label for="draft" style="margin:0">초안으로만 저장</label></div>
<div class="row"><input id="noindex" type="checkbox" name="noindex"${p.noindex ? ' checked' : ''}><label for="noindex" style="margin:0">검색에 안 보이게</label></div>
${warn.length ? `<p class="warn">광고법에 걸릴 수 있는 말: ${esc(warn.join(', '))}</p><div class="row"><input id="force" type="checkbox" name="force"><label for="force" style="margin:0">확인했고 그래도 올리기</label></div>` : ''}
<p><button class="btn" type="submit">저장</button></p></form>
<script>
// 사진: 긴 변 1600px 로 줄여 JPEG 로 다시 만든다. 다시 만들면 위치(GPS) 같은 사진 정보가 빠진다.
document.getElementById('pf').addEventListener('submit', async (e) => {
  const f = e.target, files = [...document.getElementById('photos').files].slice(0, 3);
  e.preventDefault();
  const fd = new FormData(f);
  const t = fd.get('publish_at'); if (t) fd.set('publish_at', new Date(t).toISOString());
  for (const [i, file] of files.entries()) {
    const bmp = await createImageBitmap(file); const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85));
    fd.append('photo', blob, 'p' + i + '.jpg'); fd.append('photo_wh', c.width + 'x' + c.height);
  }
  const r = await fetch(f.action, { method: 'POST', body: fd });
  document.open(); document.write(await r.text()); document.close();
});
</script>`;
}

async function adminHome(env, email, note = '') {
  const rows = (await env.DB.prepare('SELECT id, board, slug, title, status, publish_at, noindex, body FROM posts ORDER BY created_at DESC LIMIT 50').all()).results || [];
  const list = rows.map((p) => `<div class="card"><b>${esc(p.title)}</b><br><span class="meta">${esc(boardById(p.board)?.name || p.board)} · ${p.status === 'published' ? (p.publish_at > nowIso() ? '예약 ' + kst(p.publish_at) : '공개') : p.status === 'draft' ? '초안' : '숨김'}${shouldNoindex(p) && p.status === 'published' ? ' · 검색 안 보임' : ''}</span><div class="row" style="margin-top:8px"><a class="btn" href="/admin/edit/${p.id}">고치기</a>${p.status === 'published' ? `<a href="${postPath(p)}">보기</a>` : ''}<form method="post" action="/admin/hide" style="margin:0"><input type="hidden" name="id" value="${p.id}"><button class="btn" style="background:var(--sub)">${p.status === 'hidden' ? '다시 보이기' : '숨기기'}</button></form></div></div>`).join('');
  return html(page({ title: '글쓰기 | 청효 소식판', noindex: true, body: `<h1>소식 올리기</h1><p class="meta">${esc(email)}로 들어옴</p>${note ? `<p class="card">${note}</p>` : ''}${adminForm()}<h2>올린 글</h2>${list || '<p class="lead">아직 없음</p>'}<p><a href="/admin/probe">시세 자료 연결 확인</a></p>` }), 200, { 'cache-control': 'no-store' });
}

async function adminSave(env, req, email) {
  const fd = await req.formData();
  const id = Number(fd.get('id')) || null;
  const board = String(fd.get('board') || '');
  const title = String(fd.get('title') || '').trim().slice(0, 80);
  const body = String(fd.get('body') || '').trim().slice(0, 8000);
  if (!boardById(board) || !title || !body) return adminHome(env, email, '<span class="warn">게시판·제목·본문을 모두 넣어 주세요.</span>');
  const warn = riskyWords(title + ' ' + body);
  if (warn.length && !fd.get('force')) {
    return html(page({ title: '확인 필요 | 청효 소식판', noindex: true, body: `<h1>저장 전에 확인해 주세요</h1>${adminForm({ id, board, title, body, status: fd.get('draft') ? 'draft' : 'published', noindex: fd.get('noindex') ? 1 : 0 }, warn)}` }), 200, { 'cache-control': 'no-store' });
  }
  const t = nowIso();
  const at = String(fd.get('publish_at') || '') || t;
  const status = fd.get('draft') ? 'draft' : 'published';
  const noindex = fd.get('noindex') ? 1 : 0;
  let postId = id;
  if (id) {
    await env.DB.prepare('UPDATE posts SET board=?, title=?, body=?, status=?, noindex=?, updated_at=? WHERE id=?').bind(board, title, body, status, noindex, t, id).run();
  } else {
    const r = await env.DB.prepare('INSERT INTO posts (board, slug, title, body, status, noindex, publish_at, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?)').bind(board, slugify(title), title, body, status, noindex, at, t, t).run();
    postId = r.meta.last_row_id;
  }
  const photos = fd.getAll('photo'), wh = fd.getAll('photo_wh');
  let photoNote = '';
  if (photos.length && !env.MEDIA) photoNote = ' 사진 보관함(R2)이 아직 켜지지 않아 사진은 빠졌습니다.';
  else for (const [i, ph] of photos.slice(0, 3).entries()) {
    if (!ph || typeof ph === 'string' || ph.size > 4e6) continue;
    const key = `${postId}-${Date.now()}-${i}.jpg`;
    await env.MEDIA.put(key, ph.stream(), { httpMetadata: { contentType: 'image/jpeg' } });
    const [w, h] = String(wh[i] || '').split('x').map(Number);
    await env.DB.prepare('INSERT INTO media (key, post_id, alt, width, height, ord, created_at) VALUES (?,?,?,?,?,?,?)').bind(key, postId, title, w || null, h || null, i, t).run();
  }
  const saved = await env.DB.prepare('SELECT * FROM posts WHERE id=?').bind(postId).first();
  if (saved.status === 'published' && saved.publish_at <= nowIso() && !shouldNoindex(saved)) await indexNow(env, [SITE(env, req) + postPath(saved)]).catch(() => {});
  return adminHome(env, email, `저장했습니다. <a href="${postPath(saved)}">글 보기</a>${photoNote}`);
}

async function adminProbe(env, email) {
  // 대표님 폰에서 한 번 누르면: 어제 경락가격 + 오늘 날씨를 지금 받아 저장하고 결과를 보여 준다(매일 아침 7시 15분 자동 수집과 같은 일)
  const r = await collect(env);
  const ymd = kstDate(Date.now(), -1);
  const saved = (await env.DB.prepare('SELECT label, price FROM prices WHERE survey_date = ? ORDER BY price DESC LIMIT 8').bind(ymd).all()).results || [];
  const wb = await weatherBlock(env);
  const shape = r.shape ? `<p class="meta">받은 칸: ${esc(r.shape.join(', '))}</p>` : '';
  const list = saved.length ? `<ul>${saved.map((x) => `<li>${esc(x.label)} ${x.price.toLocaleString('ko-KR')}원</li>`).join('')}</ul>` : '<p>저장된 시세 없음</p>';
  return html(page({ title: '시세·날씨 연결 확인', noindex: true, body: `<h1>시세·날씨 연결 확인</h1><p class="meta">${esc(email)} · ${ymd} 경매분</p><div class="card"><b>시세: ${saved.length ? '들어옴' : r.ok ? '연결은 됨, 저장 안 됨' : '연결 안 됨'}</b><p>${esc(r.note)}</p>${list}${shape}</div>${wb || '<div class="card"><b>날씨: 아직 없음</b></div>'}<p><a href="/news/">소식판 보기</a> · <a href="/admin">돌아가기</a></p>` }), 200, { 'cache-control': 'no-store' });
}

async function admin(env, req, path) {
  if (path === '/admin/login') {
    const k = new URL(req.url).searchParams.get('k') || '';
    if (!(await tokenOk(env, k))) return html(page({ title: '관리자 전용', noindex: true, body: '<h1>열쇠가 맞지 않습니다</h1>' }), 403);
    return new Response(null, { status: 303, headers: { Location: '/admin', 'Set-Cookie': `adm=${k}; Path=/admin; Max-Age=15552000; HttpOnly; Secure; SameSite=Strict`, 'Referrer-Policy': 'no-referrer', 'cache-control': 'no-store' } });
  }
  const email = await adminEmail(req, env);
  if (!email) return html(page({ title: '관리자 전용', noindex: true, body: '<h1>관리자 전용 화면입니다</h1>' }), 403);
  if (req.method === 'POST' && !sameOrigin(req)) return new Response('forbidden', { status: 403 });
  if (path === '/admin' || path === '/admin/') return adminHome(env, email);
  if (path === '/admin/save' && req.method === 'POST') return adminSave(env, req, email);
  if (path === '/admin/hide' && req.method === 'POST') {
    const id = Number((await req.formData()).get('id'));
    await env.DB.prepare("UPDATE posts SET status = CASE status WHEN 'hidden' THEN 'published' ELSE 'hidden' END, updated_at=? WHERE id=?").bind(nowIso(), id).run();
    return adminHome(env, email, '바꿨습니다.');
  }
  const m = path.match(/^\/admin\/edit\/(\d+)$/);
  if (m) {
    const p = await env.DB.prepare('SELECT * FROM posts WHERE id=?').bind(Number(m[1])).first();
    if (!p) return notFound();
    return html(page({ title: '고치기', noindex: true, body: `<h1>글 고치기</h1>${adminForm(p)}` }), 200, { 'cache-control': 'no-store' });
  }
  if (path === '/admin/probe') return adminProbe(env, email);
  return notFound();
}

/* ---------------- 시세 수집(하루 한 번) ---------------- */
export async function collect(env, now = Date.now()) {
  const ymd = kstDate(now, -1).replace(/-/g, '');
  const r = await fetchDay(await withKey(env), ymd);
  for (const row of r.rows) {
    await env.DB.prepare('INSERT OR REPLACE INTO prices (survey_date, series, label, price, heads, fetched_at) VALUES (?,?,?,?,?,?)').bind(row.survey_date, row.series, row.label, row.price, row.heads, nowIso()).run();
  }
  await env.DB.prepare('INSERT INTO collect_log (at, ok, note) VALUES (?,?,?)').bind(nowIso(), r.ok ? 1 : 0, `${ymd}: ${r.note}; 저장 ${r.rows.length}줄; 칸 ${JSON.stringify(r.fields || null)}; 모양 ${JSON.stringify(r.shape || null)}`.slice(0, 1500)).run();
  // 오늘 국물 날씨(소식판 한 칸). 하루 한 번 받아 settings 에 둔다(새 표 없음)
  const today = kstDate(now, 0).replace(/-/g, '');
  const keyEnv = await withKey(env);
  const w = await fetchWeather(env, today, keyEnv.DATA_GO_KEY);
  if (w.ok) await env.DB.prepare('INSERT OR REPLACE INTO settings (k, v, updated_at) VALUES (?,?,?)').bind('weather_today', JSON.stringify(w.w), nowIso()).run();
  await env.DB.prepare('INSERT INTO collect_log (at, ok, note) VALUES (?,?,?)').bind(nowIso(), w.ok ? 1 : 0, w.note).run();
  return r;
}

/* ---------------- 매일 한 건(src/queue.js) ---------------- */
/** 오늘(KST) 날짜 글을 한 번만 올린다. 광고법 위험 단어가 있으면 올리지 않고 기록만 남긴다. */
export async function publishQueued(env, now = Date.now(), queue = QUEUE) {
  const today = kstDate(now, 0);
  const item = queue.find((q) => q.date === today && !q.hold);
  if (!item) return { ok: true, note: `${today}: 올릴 글 없음` };
  const doneKey = `queue:${today}`;
  if (await setting(env, doneKey)) return { ok: true, note: `${today}: 이미 올림` };
  const log = (ok, note) => env.DB.prepare('INSERT INTO collect_log (at, ok, note) VALUES (?,?,?)').bind(new Date(now).toISOString(), ok ? 1 : 0, note).run().catch(() => {});
  const warn = riskyWords(item.title + ' ' + item.body);
  if (!boardById(item.board) || warn.length) { await log(false, `매일 글 ${today} 안 올림: ${warn.join(', ') || '게시판 없음'}`); return { ok: false }; }
  const t = new Date(now).toISOString();
  const r = await env.DB.prepare('INSERT INTO posts (board, slug, title, body, status, noindex, publish_at, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?)').bind(item.board, slugify(item.title), item.title, item.body, 'published', 0, t, t, t).run();
  const id = r.meta?.last_row_id;
  await env.DB.prepare('INSERT OR REPLACE INTO settings (k, v, updated_at) VALUES (?,?,?)').bind(doneKey, String(id ?? '1'), t).run();
  await log(true, `매일 글 ${today} 올림: ${id}`);
  newsState = null;
  const post = { id, board: item.board, slug: slugify(item.title), body: item.body, status: 'published', noindex: 0 };
  if (id && !shouldNoindex(post) && env.SITE_URL) await indexNow(env, [env.SITE_URL.replace(/\/$/, '') + postPath(post)]).catch(() => {});
  return { ok: true, id };
}

/** 이미 올라간 매일 글의 틀린 문장을 고친다. 글 번호는 올릴 때 적어 둔 settings queue:<날짜> 에서 찾는다. */
export async function applyFixes(env, now = Date.now(), fixes = FIXES) {
  const t = new Date(now).toISOString();
  let changed = 0;
  for (const f of fixes) {
    const id = Number(await setting(env, `queue:${f.date}`));
    if (!id) continue;
    const p = await env.DB.prepare('SELECT * FROM posts WHERE id = ?').bind(id).first();
    if (!p || !p.body.includes(f.from)) continue;
    await env.DB.prepare('UPDATE posts SET body=?, updated_at=? WHERE id=?').bind(p.body.replace(f.from, () => f.to), t, id).run();
    await env.DB.prepare('INSERT INTO collect_log (at, ok, note) VALUES (?,?,?)').bind(t, 1, `${f.date} 글 문장 고침: ${id}`).run().catch(() => {});
    changed++;
  }
  return changed;
}

/* ---------------- 고정 페이지에 끼울 최근 소식(작은 JSON) ---------------- */
async function liveJson(env) {
  const posts = (await latest(env, null, 3)).map((p) => ({ title: p.title, url: postPath(p), board: boardById(p.board)?.name, at: p.publish_at }));
  return new Response(JSON.stringify({ posts }), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=60' } });
}

/** 검색 닫힘이면 모든 응답(쪽·사이트맵·RSS·JSON·사진·오류·이동)에 X-Robots-Tag 를 붙인다. */
function tagRobots(res, env) {
  if (searchOpen(env)) return res;
  const r = new Response(res.body, res);
  r.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  return r;
}

export default {
  async fetch(req, env, ctx) {
    CLOSED = !searchOpen(env);
    const path = new URL(req.url).pathname;
    if (path === '/robots.txt') {
      const body = CLOSED ? ROBOTS_CLOSED : `User-agent: *\nDisallow: /admin\nSitemap: ${SITE(env, req)}/sitemap.xml\n`;
      return tagRobots(new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=300' } }), env);
    }
    return tagRobots(await route(req, env, ctx), env);
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(Promise.allSettled([collect(env), publishQueued(env), applyFixes(env)]));
  },
};

async function route(req, env, ctx) {
  {
    const url = new URL(req.url);
    const path = url.pathname;
    try {
      if (path === '/admin' || path.startsWith('/admin/')) return await admin(env, req, path);
      if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('method not allowed', { status: 405 });
      if (env.INDEXNOW_KEY && path === `/${env.INDEXNOW_KEY}.txt`) return new Response(env.INDEXNOW_KEY);
      if (path === '/sitemap.xml') return await sitemap(env, req);
      if (path === '/news/sitemap.xml') return searchOpen(env) ? Response.redirect(url.origin + '/sitemap.xml', 301) : await sitemap(env, req);
      if (path === '/news/feed.xml') return await feed(env, req);
      if (path === '/news/live.json') return await liveJson(env);
      if (path.startsWith('/media/') && env.MEDIA) {
        const obj = await env.MEDIA.get(path.slice(7));
        return obj ? new Response(obj.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable' } }) : notFound();
      }
      if (path === '/news' ) return Response.redirect(url.origin + '/news/', 301);
      if (path === '/news/') {
        const st = await newsHas(env);
        const posts = await latest(env, null, 20);
        const price = await priceBlock(env), list = listHtml(posts);
        const empty = !price && !list;
        const body = `${head('Journal', '브랜드 소식', '지월리 메밀향과 청효 한우곰탕 매장 소식, 국물 노트, 한우 시세를 올립니다.')}${boardTabs(shownBoards(st), '')}${empty ? emptyNote() : `${await weatherBlock(env)}${price}${list}`}`;
        // 글도 시세도 없으면 검색에 내지 않는다(빈 쪽이 색인되지 않게)
        return html(await bpage(env, { title: '브랜드 소식', description: '지월리 메밀향과 청효 한우곰탕의 매장 소식, 국물 노트, 한우 시세.', path: '/news/', canonical: `${SITE(env, req)}/news/`, noindex: empty, body }), 200, { 'cache-control': 'public, max-age=60' });
      }
      const m = path.match(/^\/news\/([a-z]+)\/(?:(\d+)(?:-[^/]*)?\/?)?$/);
      if (m) {
        const b = boardById(m[1]);
        if (!b) return notFoundPublic(env, path);
        if (!m[2]) return path.endsWith('/') ? await boardPage(env, req, b) : Response.redirect(url.origin + path + '/', 301);
        return await postPage(env, req, b, Number(m[2]));
      }
      if (path === TPL_PATH) return notFoundPublic(env, path); // 틀 파일은 손님에게 내보내지 않는다
      if (env.ASSETS) return withNewsLinks(env, await env.ASSETS.fetch(req)); // 나중에 고정 페이지도 같은 Worker 로 옮기면 여기서 나간다
      return notFound();
    } catch (e) {
      console.log('error', path, e && e.message);
      if (path.startsWith('/admin')) return html(page({ title: '잠시 오류', noindex: true, body: '<h1>잠시 문제가 생겼습니다</h1><p>조금 뒤 다시 열어 주세요.</p>' }), 500);
      return html(await bpage(env, { title: '잠시 오류', path, noindex: true, body: `${head('Journal', '잠시 문제가 생겼습니다', '조금 뒤 다시 열어 주세요.')}<section class="journal shell"><div class="cta-row"><a class="btn sub" href="/">홈으로<i>→</i></a></div></section>` }).catch(() => '잠시 문제가 생겼습니다'), 500);
    }
  }
}
