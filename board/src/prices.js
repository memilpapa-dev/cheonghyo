// 오늘의 한우 시세: 축산물품질평가원 축산물경락가격정보(공공데이터포털 15057912, 이용허락 제한 없음, 자동승인).
// 왜 aT 가 아닌가: 식비표가 모으는 aT 최근일자 가격에는 2026년 11~12월 축산(부류 500) 줄이 0건이었다(식비표 D1 확인, 2026-12-08).
// 인증키(DATA_GO_KEY)는 Cloudflare 비밀값에만 둔다. 로그·화면·오류에 키가 나가지 않게 redact 를 거친다.
// 주의: 응답 칸 이름은 첫 실제 응답을 본 뒤 FIELD 에 확정한다(/admin/probe). 그 전에는 저장하지 않는다.
export const ENDPOINT = 'http://data.ekape.or.kr/openapi-data/service/user/grade/auct/cattle';
// 응답 모양이 문서마다 달라, 첫 수집에서 차례로 시도해 정상 응답이 온 주소를 쓴다(결과는 collect_log 에 남김).
export const ENDPOINTS = [
  ['http://data.ekape.or.kr/openapi-data/service/user/grade/auct/cattle', 'range'],
  ['http://data.ekape.or.kr/openapi-data/service/user/grade/auct/cattleGrade', 'range'],
  ['http://data.ekape.or.kr/openapi-data/service/user/grade/liveauct/cattleGrade', 'day'],
];
export const SOURCE_NAME = '축산물품질평가원 축산물경락가격정보(공공데이터포털)';

// 첫 응답을 보고 채울 칸 이름. null 이면 수집은 원문 모양만 기록하고 값은 저장하지 않는다.
export const FIELD = { date: null, breed: null, grade: null, price: null, heads: null };

export function normalizeKey(raw) {
  const k = String(raw ?? '').trim();
  if (!/%[0-9A-Fa-f]{2}/.test(k)) return k;
  try { return decodeURIComponent(k); } catch { return k; }
}

export function redact(text, key) {
  let s = String(text ?? '').replace(/(serviceKey=)[^&\s"'<>]*/gi, '$1***');
  if (key) for (const f of new Set([key, normalizeKey(key), encodeURIComponent(normalizeKey(key))])) if (f && f.length >= 8) s = s.split(f).join('***');
  return s;
}

export function buildUrl(key, ymd, endpoint = ENDPOINT, style = 'range') {
  const u = new URL(endpoint);
  if (style === 'day') u.searchParams.set('auctDate', ymd);
  else { u.searchParams.set('startYmd', ymd); u.searchParams.set('endYmd', ymd); }
  u.searchParams.set('numOfRows', '200');
  u.searchParams.set('serviceKey', normalizeKey(key));
  return u.toString();
}

/** 단순 XML 읽기: <item>…</item> 마다 {태그: 글자}. 공공데이터포털 응답은 한 단계짜리라 이것으로 충분하다. */
export function parseXml(xml) {
  const s = String(xml || '');
  const tag = (name) => (s.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`)) || [])[1]?.trim() ?? null;
  const items = [...s.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => {
    const o = {};
    for (const f of m[1].matchAll(/<([A-Za-z0-9_]+)>([\s\S]*?)<\/\1>/g)) o[f[1]] = f[2].trim();
    return o;
  });
  // 인증 오류는 <returnAuthMsg>SERVICE_KEY_IS_NOT_REGISTERED_ERROR</returnAuthMsg> 모양으로 온다
  return { code: tag('resultCode') || tag('returnReasonCode'), msg: tag('resultMsg') || tag('returnAuthMsg'), total: Number(tag('totalCount') ?? NaN), items };
}

/** 대표님께 보일 말. 인증 실패면 무엇을 눌러야 하는지 */
export function explain(parsed, httpStatus) {
  const m = String(parsed.msg || '');
  if (/NOT_REGISTERED|SERVICE_KEY|UNREGISTERED/i.test(m)) return '인증키가 이 자료에 등록되지 않았습니다. 공공데이터포털에서 "축산물품질평가원_축산물경락가격정보"를 활용신청해 주세요(자동승인, 반영까지 1~2시간).';
  if (/LIMITED|EXCEED/i.test(m)) return '하루 호출 한도를 넘었습니다. 내일 다시 받습니다.';
  if (httpStatus && httpStatus >= 500) return '자료 서버가 잠시 응답하지 않습니다. 다음 수집 때 다시 시도합니다.';
  if (parsed.code === '00' || parsed.code === '0') return parsed.items.length ? `정상: ${parsed.items.length}줄 받음` : '정상 응답, 이날은 경매 자료 없음(주말·휴일일 수 있음)';
  return `알 수 없는 응답(${parsed.code || '코드 없음'})`;
}

/** 칸 이름 짐작: FIELD 가 비어 있으면 첫 줄의 칸 이름으로 날짜·품종·등급·평균가·두수를 고른다. 못 고르면 null(저장 안 함). */
export function detectFields(item) {
  if (!item) return null;
  const keys = Object.keys(item); const num = (k) => Number(String(item[k] ?? '').replace(/,/g, ''));
  const pick = (re, ok = () => true) => keys.find((k) => re.test(k) && ok(k)) || null;
  const price = pick(/^(tot(al)?_?)?(avg|auct)?.*(Price|Amt)$/i, (k) => num(k) > 1000) || pick(/(Price|Amt)$/i, (k) => num(k) > 1000);
  const grade = pick(/grade.*(Nm|Name)$/i) || pick(/grade/i);
  const breed = pick(/breed.*(Nm|Name)$/i);
  const heads = pick(/(Cnt|Count)$/i, (k) => Number.isFinite(num(k)));
  const date = pick(/(Date|Ymd)$/i);
  return price && grade ? { date, breed, grade, price, heads } : null;
}

/** 한 날짜 받기 → {ok, note, rows, shape}. rows 는 FIELD 가 확정된 뒤에만 채운다. */
export async function fetchDay(env, ymd, fetcher = fetch) {
  const key = env.DATA_GO_KEY;
  if (!key) return { ok: false, note: '인증키(DATA_GO_KEY)가 아직 설정되지 않았습니다.', rows: [], shape: null };
  let status = 0, text = '', p = null, used = null, tried = [];
  const list = env.AUCT_ENDPOINT ? [[env.AUCT_ENDPOINT, env.AUCT_STYLE || 'range']] : ENDPOINTS;
  for (const [ep, style] of list) {
    try {
      const r = await fetcher(buildUrl(key, ymd, ep, style));
      status = r.status; text = await r.text();
    } catch (e) { tried.push(`${ep.split('/').slice(-2).join('/')}: 연결 실패`); continue; }
    p = parseXml(text);
    tried.push(`${ep.split('/').slice(-2).join('/')}: ${p.code || status} ${p.items.length}줄`);
    if ((p.code === '00' || p.code === '0') && p.items.length) { used = ep; break; }
    if (/NOT_REGISTERED|SERVICE_KEY/i.test(String(p.msg || ''))) break; // 키 문제면 다른 주소도 같다
  }
  if (!p) return { ok: false, note: redact('연결 실패: ' + tried.join(' / '), key), rows: [], shape: null };
  const note = redact(explain(p, status) + ` (시도: ${tried.join(' / ')})`, key);
  const shape = p.items[0] ? Object.keys(p.items[0]) : null;
  const ok = p.code === '00' || p.code === '0';
  const F = FIELD.price ? FIELD : detectFields(p.items[0]);
  if (!ok || !F) return { ok, note, rows: [], shape, used, sample: ok ? p.items.slice(0, 3) : null };
  const rows = p.items.map((it) => ({
    survey_date: `${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)}`,
    series: `${it[F.breed] || ''}|${it[F.grade] || ''}`,
    label: `${it[F.breed] || ''} ${String(it[F.grade] || '').replace(/등급$/, '')}등급`.trim(),
    price: Number(String(it[F.price] || '').replace(/,/g, '')),
    heads: F.heads ? Number(String(it[F.heads] || '').replace(/,/g, '')) || null : null,
  })).filter((r) => Number.isFinite(r.price) && r.price > 0);
  return { ok, note, rows, shape, used, fields: F };
}
