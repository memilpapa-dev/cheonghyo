// 청효 사이트 검사 규칙 한 곳. 손 점검(scripts/precheck.mjs)·배포 직전 빠른 시험(scripts/quick-test.mjs)·밤 로봇(nightly.js)이 같이 쓴다.
// Node·Worker 양쪽에서 돌도록 바깥 모듈을 쓰지 않는다.

// 효능·질병 표현(범이 검사목록 I-05, 식품표시광고법). 관문 G13 + 소식판 경고 단어 + 질병 이름을 합침.
// "암소/암·거세" 같은 정상 단어가 걸리지 않게 '항암·암 예방'처럼 붙은 꼴만 잡는다.
export const HEALTH_RE = /(몸에\s?좋|건강에\s?좋|관절에\s?좋|뼈에\s?좋|피부에\s?좋|효능|효험|면역|예방|치료|완치|특효|항암|암\s?예방|해독|디톡스|피로\s?회복|기력\s?회복|원기\s?회복|다이어트\s?효과|다이어트에\s?좋|살\s?안\s?찌|살\s?빠|혈압을\s?낮|혈당을\s?낮|당뇨|고혈압|골다공증|관절염|속이\s?편|먹어도\s?안전|안전한\s?음식|보약)/g;

// 쇠고기 이력번호는 12자리 숫자(축산물 이력제). '이력번호'라는 말이 있으면 12자리가 바로 옆에 있어야 한다.
export const TRACE_RE = /이력\s?번호[^0-9가-힣]{0,6}([0-9][0-9\s-]{0,20})?/g;

// 제품 쪽(청효 곰탕)은 원산지 표기를 둔다. 주의 단계(실패 아님): 넣을지·문구는 대표 확인 몫.
export const ORIGIN_RE = /(원산지|국내산|국산)/;
export const ORIGIN_PAGES = ['/cheonghyo/'];

/** HTML → 보이는 글(스크립트·스타일·태그 뺌). */
export function textOf(html) {
  return String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;|&quot;/g, "'")
    .replace(/\s+/g, ' ');
}

/** 한 쪽 검사. 돌려주는 값: [{level:'실패'|'주의', rule, note}] */
export function auditPage(pathName, html, { searchOpen = false } = {}) {
  const out = [];
  const t = textOf(html);
  const hit = (level, rule, note) => out.push({ level, rule, path: pathName, note });

  for (const m of t.matchAll(HEALTH_RE)) hit('실패', '금지 표현', `"${m[1]}" … ${t.slice(Math.max(0, m.index - 15), m.index + m[0].length + 15).trim()}`);

  for (const m of t.matchAll(TRACE_RE)) {
    const digits = (m[1] || '').replace(/\D/g, '');
    if (digits.length !== 12) hit('실패', '이력번호 표기', `이력번호 옆에 12자리 숫자가 없음 (${digits.length}자리)`);
  }
  if (ORIGIN_PAGES.includes(pathName) && !ORIGIN_RE.test(t)) hit('주의', '원산지 표기', '제품 쪽인데 원산지(국내산 등) 글이 없음');

  if (!searchOpen && /<html/i.test(html) && !/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html)) hit('실패', 'noindex', '검색 닫힘인데 meta robots noindex 없음');
  if (!/<title>[^<]{2,}<\/title>/i.test(html) && /<html/i.test(html)) hit('실패', '쪽 틀', '제목(title) 없음');
  return out;
}

/** HTML 안의 같은 사이트 링크(href) 목록. 바깥 주소·#·mailto·tel 은 뺀다. */
export function internalLinks(html) {
  const out = new Set();
  for (const m of String(html || '').matchAll(/href="([^"]+)"/g)) {
    const h = m[1];
    if (!h.startsWith('/') || h.startsWith('//')) continue;
    out.add(h.split('#')[0].split('?')[0] || '/');
  }
  return [...out];
}

/** 문제 묶음을 같은 줄끼리 셀 수 있게 한 줄씩(밤 로봇 비교용). */
export const problemKey = (p) => `${p.level}|${p.rule}|${p.path}|${p.note}`;
