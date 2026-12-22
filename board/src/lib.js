// 화면과 무관한 작은 도구들. 시험(test/*.test.mjs)이 이 파일을 직접 부른다.
import { boardById } from './boards.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** 제목 → 주소 조각. 한글은 그대로 두고 공백·기호만 줄인다(주소는 /news/<게시판>/<번호>-<조각>/). */
export function slugify(title) {
  const s = String(title || '').normalize('NFC').toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');
  return s || 'post';
}

/** 우리 사이트 주소(https://cheonghyo.beomihub.com/… 또는 /library/… 같은 안쪽 경로)만 링크로 바꾼다. 다른 곳 주소는 글자로 둔다. */
const OWN_LINK = /(?:https:\/\/cheonghyo\.beomihub\.com)?(\/(?:library|cheonghyo|jiwolli|story|news)\/[a-z0-9\-\/]*)/g;
const linkify = (escaped) => escaped.replace(OWN_LINK, (m, p, i, s) => (i > 0 && /[\w.]/.test(s[i - 1]) ? m : `<a href="${p}">${m}</a>`));

/** 본문 글자 → 문단 HTML. HTML 은 받지 않는다(모두 이스케이프). 빈 줄 = 새 문단, 줄바꿈 = <br>. */
export function paragraphs(body) {
  return String(body || '').replace(/\r\n?/g, '\n').trim().split(/\n{2,}/)
    .map((p) => `<p>${p.split('\n').map(line).join('<br>')}</p>`).join('\n');
}
// 줄 전체가 우리 사이트 주소면 긴 주소 대신 "자세히 보기 →" 로 보여 준다(폰에서 주소가 화면 밖으로 넘치지 않게).
const ALONE = /^\s*(?:https:\/\/cheonghyo\.beomihub\.com)?(\/(?:library|cheonghyo|jiwolli|story|news)\/[a-z0-9\-\/]*)\s*$/;
// "출처: 이름 <https://주소>" 줄은 이름을 누르면 원문이 새 창으로 열리게 한다(주소 글자는 안 보임).
const SOURCE = /^출처: (.+) <(https:\/\/[^\s<>"']+)>$/;
function line(l) {
  const s = l.match(SOURCE);
  if (s) return `<a href="${esc(s[2])}" target="_blank" rel="noopener">${esc(s[1])}</a>`;
  const m = l.match(ALONE);
  return m ? `<a href="${m[1]}">자세히 보기 →</a>` : linkify(esc(l));
}

/** 검색 노출 여부. 대표님이 직접 끈 글, 초안·숨김, 짧은 글은 noindex. */
export function shouldNoindex(post) {
  if (!post || post.status !== 'published' || post.noindex) return true;
  const b = boardById(post.board);
  const len = String(post.body || '').replace(/\s+/g, '').length;
  return !!(b && b.shortNoindex && len < b.shortNoindex);
}

/** UTC ISO → 한국 시간 글자 "2026년 12월 8일 오전 7:15" */
export function kst(iso, withTime = true) {
  const d = new Date(Date.parse(iso) + 9 * 3600e3);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getUTCFullYear(), m = d.getUTCMonth() + 1, day = d.getUTCDate();
  if (!withTime) return `${y}년 ${m}월 ${day}일`;
  const h = d.getUTCHours(), mi = String(d.getUTCMinutes()).padStart(2, '0');
  return `${y}년 ${m}월 ${day}일 ${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${mi}`;
}

/** 한국 날짜 "YYYY-MM-DD" (기준 시각 now 는 시험용으로 받는다) */
export function kstDate(now = Date.now(), offsetDays = 0) {
  return new Date(now + 9 * 3600e3 + offsetDays * 864e5).toISOString().slice(0, 10);
}

export const postPath = (p) => `/news/${p.board}/${p.id}-${p.slug}/`;

/** 첫 문단에서 설명문(meta description) 80자 */
export function summary(body, max = 80) {
  const s = String(body || '').replace(/\s+/g, ' ').trim();
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
}

/** 오른 값 ▲ 빨강, 내린 값 ▼ 파랑(범이 규칙). 바뀜 없음은 '–' */
export function change(cur, prev) {
  if (cur == null || prev == null || !prev) return { cls: 'flat', text: '–' };
  const d = cur - prev, pct = (d / prev) * 100;
  if (d === 0) return { cls: 'flat', text: '변동 없음' };
  const sign = d > 0 ? '▲' : '▼';
  return { cls: d > 0 ? 'up' : 'down', text: `${sign} ${Math.abs(d).toLocaleString('ko-KR')}원 (${Math.abs(pct).toFixed(1)}%)` };
}
