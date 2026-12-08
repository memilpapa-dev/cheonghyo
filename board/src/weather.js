// 오늘 국물 날씨: 기상청 단기예보(공공데이터포털 VilageFcstInfoService_2.0, 대표 활용신청 완료).
// 소식판 첫 화면 한 칸만. 날짜별 쪽은 만들지 않는다(얇은 쪽 금지, 범이 규약 §7).
// 매장(경기 광주시 초월읍) 위치의 오늘 최저·최고 기온과 비·눈 여부만 쓴다. 건강 효능 같은 말은 쓰지 않는다.
import { normalizeKey, redact } from './prices.js';

export const STORE = { name: '경기 광주시 초월읍', lat: 37.3737, lon: 127.2961 };
const ENDPOINT = 'https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getVilageFcst';

// 기상청 격자 변환(LCC DFS, 기상청 공개 공식)
export function toGrid(lat, lon) {
  const RE = 6371.00877, GRID = 5.0, SLAT1 = 30.0, SLAT2 = 60.0, OLON = 126.0, OLAT = 38.0, XO = 43, YO = 136;
  const D = Math.PI / 180, re = RE / GRID, s1 = SLAT1 * D, s2 = SLAT2 * D, ol = OLON * D, oa = OLAT * D;
  let sn = Math.log(Math.cos(s1) / Math.cos(s2)) / Math.log(Math.tan(Math.PI * 0.25 + s2 * 0.5) / Math.tan(Math.PI * 0.25 + s1 * 0.5));
  let sf = Math.pow(Math.tan(Math.PI * 0.25 + s1 * 0.5), sn) * Math.cos(s1) / sn;
  let ro = re * sf / Math.pow(Math.tan(Math.PI * 0.25 + oa * 0.5), sn);
  let ra = re * sf / Math.pow(Math.tan(Math.PI * 0.25 + lat * D * 0.5), sn);
  let th = lon * D - ol; if (th > Math.PI) th -= 2 * Math.PI; if (th < -Math.PI) th += 2 * Math.PI; th *= sn;
  return { nx: Math.floor(ra * Math.sin(th) + XO + 0.5), ny: Math.floor(ro - ra * Math.cos(th) + YO + 0.5) };
}

/** 오늘(KST) 02시 발표 예보에서 최저(TMN)·최고(TMX)·하늘(SKY)·강수형태(PTY) 요약 */
export function summarize(items, ymd) {
  const today = items.filter((i) => i.fcstDate === ymd);
  const val = (cat) => today.filter((i) => i.category === cat).map((i) => i.fcstValue);
  const tmn = Number(val('TMN')[0]), tmx = Number(val('TMX')[0]);
  const pty = val('PTY').map(Number).filter((x) => x > 0);
  const rain = pty.some((x) => x === 1 || x === 4 || x === 5), snow = pty.some((x) => x === 3 || x === 7), mix = pty.some((x) => x === 2 || x === 6);
  const sky = val('SKY').map(Number); const cloudy = sky.filter((x) => x >= 3).length > sky.length / 2;
  const sky1 = snow ? '눈 소식' : rain || mix ? '비 소식' : cloudy ? '흐림' : '맑음';
  if (!Number.isFinite(tmn) || !Number.isFinite(tmx)) return null;
  return { date: ymd, tmn, tmx, sky: sky1 };
}

// 날씨에 맞춘 한 줄(효능 말 없이, 먹는 방법만)
export function soupLine(w) {
  if (!w) return '';
  if (w.sky === '눈 소식' || w.tmx <= 0) return '종일 영하권이에요. 따뜻한 국물이 생각나는 날이에요.';
  if (w.sky === '비 소식') return '비 소식이 있어요. 매장은 포장도 됩니다.';
  if (w.tmx >= 28) return '더운 날이에요. 매장에는 물막국수도 있어요.';
  if (w.tmn <= 5) return '아침저녁이 쌀쌀해요. 따뜻한 곰탕 한 그릇 생각나는 날이에요.';
  return '';
}

export async function fetchWeather(env, ymd, key, fetcher = fetch) {
  if (!key) return { ok: false, note: '인증키 없음' };
  const { nx, ny } = toGrid(STORE.lat, STORE.lon);
  const u = new URL(ENDPOINT);
  for (const [k, v] of Object.entries({ pageNo: '1', numOfRows: '1000', dataType: 'JSON', base_date: ymd, base_time: '0200', nx: String(nx), ny: String(ny) })) u.searchParams.set(k, v);
  u.searchParams.set('serviceKey', normalizeKey(key));
  try {
    const r = await fetcher(u.toString()); const t = await r.text();
    let j; try { j = JSON.parse(t); } catch { return { ok: false, note: redact('날씨 응답이 JSON 이 아님: ' + t.slice(0, 120), key) }; }
    const code = j?.response?.header?.resultCode; const items = j?.response?.body?.items?.item || [];
    if (code !== '00') return { ok: false, note: redact(`날씨 응답 ${code} ${j?.response?.header?.resultMsg || ''}`, key) };
    const w = summarize(items, ymd);
    return w ? { ok: true, w, note: `날씨 ${ymd} 격자 ${nx},${ny}` } : { ok: false, note: `날씨 ${ymd}: 최저·최고 값 없음` };
  } catch (e) { return { ok: false, note: redact('날씨 연결 실패: ' + (e && e.message), key) }; }
}
