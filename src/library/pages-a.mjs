// 부위 4쪽 + 비교 4쪽. 글 속 숫자는 전부 data.mjs 에서 읽어 끼운다. 청효 사실은 대표 확인 사항(2026-12-10)만.
import { auc, aucSex, cons, won, num, AUC_MONTH } from './data.mjs';
const AU = 'ekape-hanwoo-auction-2026-10', CO = 'ekape-hanwoo-consumer-2026', OW = 'cheonghyo-owner';
const G = ['1++', '1+', '1', '2', '3'];
const rowsFor = part => G.map(g => { try { const a = auc(part, g); return [`${g}등급`, `${num(a.heads)}두`, num(a.avg), num(a.max), num(a.min)]; } catch { return null; } }).filter(Boolean);
const head = ['등급', '경락 두수', '평균가(원/kg)', '최고(원/kg)', '최저(원/kg)'];
const pct = (a, b) => Math.round((a / b - 1) * 100);
const sagol = auc('사골'), kkori = auc('꼬리'), yangji = auc('양지'), ansim = auc('안심'), jabppyeo = auc('잡뼈'), ujok = auc('우족'), satae = auc('사태');
// 1++가 1등급보다 높은 정도(%). 음수면 1등급이 더 높다
const gap = part => pct(auc(part, '1++').avg, auc(part, '1').avg);
const share = (a, all) => Math.round(a.heads / all.heads * 100); // 거래 두수에서 차지하는 몫(%)
const pct2 = (hi, lo) => Math.round((1 - lo / hi) * 100); // 높은 값에서 낮은 값으로 내려간 정도(%)
const kF = aucSex('꼬리', '암'), kM = aucSex('꼬리', '거세');
const s1 = auc('사골', '1++'), s3 = auc('사골', '1'), k1 = auc('꼬리', '1++'), k3 = auc('꼬리', '1'), y1 = auc('양지', '1++'), y3 = auc('양지', '1');
export const pagesA = [
{
  id: 'cut-sagol', type: 'cut', slug: 'sagol', rel: 'direct', sources: [AU, OW], refs: ['ref-sagol', 'ref-tteokguk', 'ref-sangap', 'ref-chuchul', 'ref-gwanneung'],
  title: '사골은 소의 어느 부위이고, 곰탕에서 어떤 몫을 할까요?',
  answer: '사골은 소의 앞다리와 뒷다리 뼈로, 곰탕과 설렁탕의 재료로 널리 쓰입니다. 청효 한우곰탕에서는 원재료의 40%를 차지합니다.',
  related: ['kkori', 'kkori-vs-sagol', 'buwi-gyeongrakga', 'gomtang-4jong', 'satae-vs-sagol', 'amso-geose-ppyeo'],
  blocks: [
    { map: 1, label: '사골의 위치', on: [0, 2], names: [['앞다리 뼈'], [], ['뒷다리 뼈']], cap: '앞다리 뼈는 앞사골, 뒷다리 뼈는 뒷사골이라고 부릅니다. 소 한 마리에 모두 8개입니다. (축산물등급판정소 자료)' },
    { h2: '경락 시장에서 본 사골' },
    { p: `${AUC_MONTH} 한우 경락 시장에서 사골은 ${num(sagol.heads)}두 단위로 거래됐고, 평균 가격은 kg당 ${won(sagol.avg)}이었습니다. 같은 시장의 양지는 ${won(yangji.avg)}, 구이용 안심은 ${won(ansim.avg)}이니, 뼈 부위는 살코기 부위와 값의 자릿수가 다릅니다. 이 숫자는 도매 경매값이라 정육점이나 온라인 소매가와는 다르고, 뼈와 살코기를 같은 잣대로 비교할 수도 없다는 점을 먼저 알아 두면 좋습니다.` },
    { table: 1, caption: `사골 등급별 경락가격 (${AUC_MONTH})`, head, rows: rowsFor('사골'), source: AU, note: '3등급은 1두라 참고용' },
    { p: `등급 사이의 차이도 눈에 띕니다. 1++ 사골의 평균은 kg당 ${won(s1.avg)}이고 1등급은 ${won(s3.avg)}으로, 1++ 쪽이 약 ${pct(s1.avg, s3.avg)}% 높습니다. 같은 달 등심은 ${gap('등심')}%, 채끝은 ${gap('채끝')}%로 차이가 더 컸고, 안심은 ${gap('안심')}%로 사골과 큰 차이가 없었습니다. 잡뼈는 ${gap('잡뼈')}%여서 뼈 부위끼리도 달랐습니다.` },
    { usage: 1, usage: ['곰탕과 설렁탕: 축산물등급판정소는 사골을 곰탕과 설렁탕에 널리 쓰는 재료로 소개합니다.', '떡국 국물: 한국민족문화대백과사전에 실린 조랭이떡국은 사골을 푹 곤 물에 양지머리를 삶아 국물을 냅니다.', '여러 번 우리는 재료: 축산물등급판정소 자료에는 6시간 끓여 뼈를 건지고, 식혀서 지방을 걷어 낸 뒤, 같은 방법으로 두 번 더 우리는 방법이 나옵니다.'] },
    { ratio: 1, label: '청효 한우곰탕 원재료 비율: 사골 40%, 꼬리 25%, 도가니 20%, 모둠뼈 15%', rows: [['사골', 40], ['꼬리', 25], ['도가니', 20], ['모둠뼈', 15]] },
    { h2: '오래 끓이면 국물은 얼마나 진해질까요?' },
    { table: 1, caption: '소뼈를 끓인 시간과 국물의 변화 (2015년 연구)', head: ['끓인 시간', '고형분(%)', '투명도 점수(15점 척도)'], rows: [['1시간', '0.24', '3.20'], ['2시간', '0.42', '2.81'], ['4시간', '0.80', '2.01'], ['6시간', '1.55', '1.63'], ['12시간', '2.50', '1.28']], source: 'ref-sangap', note: '거세 한우 사골·잡뼈·마구리를 5:3:2로 섞고 물을 두 배 부어 보통 압력에서 끓인 시험. 청효 제품을 잰 값이 아닙니다' },
    { p: '고형분은 물을 뺀 나머지, 곧 국물에 녹아 나온 것의 양입니다. 이 시험에서는 1시간에 0.24%이던 고형분이 12시간에는 2.50%로 열 배 넘게 늘었고, 투명도 점수는 내려가 국물이 점점 흐려졌습니다. 사골만 끓인 시험은 아니고 잡뼈와 마구리도 섞여 있습니다.' },
    { h2: '몇 번까지 우릴까요?' },
    { p: '축산과학원 연구진은 한우 사골을 네 번까지 우려 비교했습니다. 2007년 논문에서 국물의 탁도는 두 번째까지 올라갔다가 세 번째와 네 번째에 내려갔습니다. 2008년 논문에서는 사람이 매긴 색·향·맛 점수가 두 번째 뒤로 낮아졌습니다. 우려내는 횟수가 늘수록 계속 좋아지는 것은 아니었습니다. 물의 양과 끓이는 시간이 집마다 다르니 횟수는 참고로만 보세요.' },
  ],
  voice: '청효 한우곰탕은 1++ 한우의 사골 40%, 꼬리 25%, 도가니 20%, 모둠뼈 15%로 끓입니다. 이 가운데 사골이 가장 큰 몫입니다. 무쇠 가마솥에서 7시간씩 세 번, 모두 21시간을 끓인 뒤 식혀서 굳은 기름을 걷어 냅니다. 한 봉은 550g이며 [[@cheonghyo|청효 한우곰탕 소개]]에서 만드는 과정을 볼 수 있습니다.',
},
{
  id: 'cut-kkori', type: 'cut', slug: 'kkori', rel: 'direct', sources: [AU, OW], refs: ['ref-gomguk', 'ref-sagol'],
  title: '꼬리는 어떤 부위이고, 사골과는 무엇이 다를까요?',
  answer: '꼬리는 소의 맨 뒤쪽 부위이고, 사골은 앞다리와 뒷다리 뼈입니다. 꼬리는 꼬리곰탕의 주재료이며, 청효 한우곰탕에서는 원재료의 25%를 차지합니다.',
  related: ['sagol', 'kkori-vs-sagol', 'kkorigomtang', 'buwi-gyeongrakga', 'kkori-vs-yangji-yeongyang', 'kkori-vs-galbi'],
  blocks: [
    { map: 1, label: '꼬리의 위치', on: [2], names: [[], [], ['꼬리']], cap: '꼬리는 소의 맨 뒤쪽입니다.' },
    { h2: '경락 시장에서 본 꼬리' },
    { p: `${AUC_MONTH} 경락 시장에서 꼬리는 ${num(kkori.heads)}두가 거래됐고 평균 가격은 kg당 ${won(kkori.avg)}이었습니다. 같은 달 사골 평균 ${won(sagol.avg)}의 약 ${(kkori.avg / sagol.avg).toFixed(1)}배이고, 우족 ${won(ujok.avg)}, 잡뼈 ${won(jabppyeo.avg)}보다도 높아, 사골·꼬리·우족·잡뼈 네 가지 가운데 값이 가장 높았습니다.` },
    { table: 1, caption: `꼬리 등급별 경락가격 (${AUC_MONTH})`, head, rows: rowsFor('꼬리'), source: AU, note: '평균가는 등급이 높을수록 높고, 최저가는 등급 순서와 다름' },
    { p: `등급별로 보면 1++ 꼬리는 kg당 ${won(k1.avg)}, 1등급은 ${won(k3.avg)}입니다. 1++ 쪽이 약 ${pct(k1.avg, k3.avg)}% 높게 거래됐습니다. 같은 달 꼬리의 경락 두수는 ${num(kkori.heads)}두였습니다.` },
    { usage: ['꼬리곰탕: 소의 꼬리를 주재료로 끓입니다. 100g당 영양은 [[kkorigomtang|꼬리곰탕 쪽]]에 있습니다.', '여러 재료와 함께 끓이는 곰국: 한국민족문화대백과사전은 옛 요리책 『시의전서』의 곰국에 다리뼈·사태·도가니 등과 함께 꼬리가 들어간다고 적고 있습니다.', '청효 한우곰탕: 사골 40%에 꼬리 25%를 함께 씁니다.'] },
    { h2: '거래된 꼬리는 어떤 소에서 나왔을까요?' },
    { table: 1, caption: `암소와 거세우의 꼬리 경락가격 (${AUC_MONTH}, 전체 등급)`, head: ['구분', '경락 두수', '평균가(원/kg)', '최고(원/kg)', '최저(원/kg)'], rows: [['암소', kF], ['거세우', kM]].map(([n, a]) => [n, `${num(a.heads)}두`, num(a.avg), num(a.max), num(a.min)]), source: AU, note: `암소는 ${kF.heads}두뿐이라 참고용` },
    { p: `이 달 꼬리 ${num(kkori.heads)}두 가운데 ${num(kM.heads)}두가 거세우였고, 암소는 ${kF.heads}두였습니다. 평균가는 거세우가 kg당 ${won(kM.avg)}, 암소가 ${won(kF.avg)}이었습니다. 자료 전체의 최저가 ${won(kkori.min)}은 암소 쪽에서 나온 값이고, 거세우만 보면 가장 낮은 값도 ${won(kM.min)}이었습니다.` },
    { p: `등급으로 나누면 1++가 ${num(k1.heads)}두로 전체의 ${share(k1, kkori)}%를 차지했습니다. 1+ 등급은 ${share(auc('꼬리', '1+'), kkori)}%, 1등급은 ${share(k3, kkori)}%, 2등급은 ${share(auc('꼬리', '2'), kkori)}%입니다. 경매에 나온 꼬리 넷 가운데 셋이 1++였던 셈이라, 전체 평균가도 1++ 값에 가깝습니다.` },
  ],
  voice: '청효 한우곰탕에서 꼬리는 원재료의 25%입니다. 사골 40%에 이어 두 번째로 큰 몫이고, 도가니 20%와 모둠뼈 15%가 그 뒤를 잇습니다. 한우 1++ 등급 재료를 무쇠 가마솥에 넣고 7시간씩 세 번 끓입니다. 조미료·추출물·분말은 넣지 않습니다.',
},
{
  id: 'cut-yangji', type: 'cut', slug: 'yangji', rel: 'direct', sources: [AU, CO, OW], refs: ['ref-cuts', 'ref-uses', 'ref-yangji', 'ref-tteok', 'ref-unit'],
  title: '양지는 어떤 부위이고, 어떤 국물 요리에 쓰일까요?',
  answer: '양지는 국과 탕, 떡국 국물에 쓰입니다. 소의 앞가슴에서 배 아래쪽까지 걸친 살코기로, 오래 끓이면 국물이 진해집니다.',
  related: ['yangji-vs-sagol', 'yangji-vs-kkori', 'yangji-haejangguk', 'buwi-gyeongrakga', 'galbi-vs-yangji', 'sobija-gagyeok-heureum'],
  blocks: [
    { map: 1, label: '양지의 위치', on: [0, 1], names: [['앞가슴'], ['배 아래쪽'], []], cap: '양지에는 양지머리, 차돌박이, 업진살, 업진안살, 치마살, 앞치마살 등이 들어갑니다. (농사로 자료)' },
    { h2: '경락과 소비자 시장의 양지' },
    { p: `${AUC_MONTH} 경락 시장에서 양지는 ${num(yangji.heads)}두로, 한우 대분할 가운데 거래 두수가 가장 많았습니다. 평균 가격은 kg당 ${won(yangji.avg)}이고 가장 높게 거래된 값은 ${won(yangji.max)}에 이릅니다. 가장 낮은 값은 ${won(yangji.min)}이어서 최고와 최저의 폭이 큽니다.` },
    { table: 1, caption: `양지 등급별 경락가격 (${AUC_MONTH})`, head, rows: rowsFor('양지'), source: AU },
    { g3: 1, label: '양지 소비자가격, 5월부터 10월까지', months: cons('양지', '1++등급').months, series: [{ name: '1++등급', v: cons('양지', '1++등급').v }, { name: '1등급', v: cons('양지', '1등급').v }], source: CO, unit: '원/100g' },
    { p: `소비자가격은 경락가격과 별개로 움직입니다. 5월부터 10월까지 1++ 양지의 소비자가격은 ${num(cons('양지', '1++등급').v[0])}원에서 ${num(cons('양지', '1++등급').v[5])}원으로 바뀌었습니다. 같은 기간 1등급은 ${num(cons('양지', '1등급').v[0])}원에서 ${num(cons('양지', '1등급').v[5])}원이었습니다.` },
    { usage: ['국과 탕: 농촌진흥청은 국이나 탕에 알맞은 부위로 갈비, 목심, 양지, 도가니, 사태를 꼽습니다.', '전골과 조림: 축산물품질평가원 소식지는 양지머리를 질기지만 향미가 강한 부위로 설명하며, 오래 끓이는 전골·조림·탕에 맞는다고 합니다.', '떡국: 한국민족문화대백과사전은 양지머리를 푹 고아 기름기를 걷어 낸 국물을 떡국에 쓴다고 소개합니다.'] },
  ],
  voice: '지월리 메밀향 매장의 곰탕 메뉴는 기본 13,000원과, 양지를 두 배로 담은 특 17,000원 두 가지입니다. 두 메뉴의 값 차이는 4,000원입니다. 매장 안내는 [[@visit|지월리 메밀향 방문 안내]]에 있습니다.',
  voiceBrand: 'jiwolli',
},
{
  id: 'cut-prices', type: 'cut', slug: 'buwi-gyeongrakga', rel: 'direct', sources: [AU, OW], refs: ['ref-cuts', 'ref-uses', 'ref-sagol', 'ref-gomguk', 'ref-seolleong'],
  title: '한우 15개 부위, 경락가는 얼마나 차이 날까요?',
  answer: `경락 시장에서 가장 비싼 부위와 가장 싼 뼈 부위는 약 ${Math.round(auc('특수부위').avg / auc('잡뼈').avg)}배 차이가 납니다. 곰탕에 쓰는 사골·꼬리는 아래쪽에 있습니다.`,
  related: ['sagol', 'kkori', 'yangji', 'grade-gap', 'moksim-vs-apdari', 'udun-vs-seoldo', 'amso-geose-gogi'],
  blocks: [
    { map: 1, label: '대분할 부위의 위치', on: [0, 1, 2], names: [['목심', '앞다리', '양지', '사태'], ['등심', '채끝', '안심', '갈비', '양지'], ['우둔', '설도', '사태']], cap: '농사로의 부위 설명을 크게 세 칸으로 나눈 그림입니다. 양지는 앞가슴에서 배까지, 사태는 앞다리와 뒷다리에 걸쳐 있어 두 칸에 적었습니다. 뼈 부위(사골·우족·꼬리·잡뼈)는 뺐습니다.' },
    (() => { const parts = ['특수부위', '안심', '채끝', '등심', '양지', '앞다리', '우둔', '목심', '설도', '사태', '갈비', '꼬리', '우족', '사골', '잡뼈'].map(p => [p, auc(p).avg]).sort((a, b) => b[1] - a[1]);
      return { g5: 1, label: `한우 부위별 경락 평균가 (${AUC_MONTH}, 원/kg)`, rows: parts.map(([p, v]) => [p, v, num(v), ['사골', '꼬리'].includes(p)]), source: AU, note: '막대 길이는 가장 비싼 부위 기준' }; })(),
    { p: `위 그림에서 굵은 막대가 곰탕에 쓰이는 사골과 꼬리입니다. ${AUC_MONTH} 평균으로 가장 높은 특수부위는 kg당 ${won(auc('특수부위').avg)}, 안심은 ${won(ansim.avg)}이고, 가장 낮은 잡뼈는 ${won(jabppyeo.avg)}이었습니다. 구이용 상위 세 부위와 뼈 부위 사이에는 값이 수십 배의 간격이 있습니다.` },
    { table: 1, caption: `국물에 많이 쓰는 부위의 경락가격 (${AUC_MONTH})`, head: ['부위', '경락 두수', '평균가(원/kg)', '최고(원/kg)', '최저(원/kg)'], rows: ['양지', '사태', '꼬리', '우족', '사골', '잡뼈'].map(p => { const a = auc(p); return [p, `${num(a.heads)}두`, num(a.avg), num(a.max), num(a.min)]; }), source: AU },
    { p: '경락가격은 도매 경매에서 정해진 값이어서 정육점·마트·식당에서 받는 값과는 다릅니다. 또 같은 부위라도 등급과 상태에 따라 값이 갈리므로, 이 표는 부위 사이의 상대적인 위치를 보는 용도로 읽는 것이 알맞습니다.' },
    { usage: ['구이·스테이크용: 안심·채끝·등심처럼 값이 높은 부위가 여기에 속합니다.', '국과 탕: 농촌진흥청은 갈비·목심·양지·사태를 국이나 탕에 알맞은 부위로 꼽습니다.', '국물용 뼈: 사골은 곰탕과 설렁탕에, 꼬리는 꼬리곰탕에, 우족은 설렁탕에 들어갑니다.'], h: '부위를 쓰임새로 나누면' },
  ],
  voice: '청효 한우곰탕의 재료 가운데 사골과 꼬리는 이 목록에서 값이 낮은 아래쪽에 있습니다. 도가니는 이번 경락 자료에 따로 나오지 않아 값을 싣지 못했습니다. 청효가 쓰는 모둠뼈가 자료의 잡뼈와 같은 구성인지는 확인하지 못해 값을 연결하지 않았습니다. 각 뼈가 어느 비율로 들어가는지는 [[sagol|사골 쪽]]에, 제품 이야기는 [[@cheonghyo|청효 한우곰탕 소개]]에 적었습니다.',
},
{
  id: 'cmp-kkori-sagol', type: 'cmp', slug: 'kkori-vs-sagol', rel: 'direct', sources: [AU, OW], refs: ['ref-sagol'],
  title: '꼬리와 사골 중 곰탕 국물에는 무엇이 더 맞을까요?',
  answer: '사골은 다리뼈이고, 꼬리는 소의 맨 뒤쪽 부위입니다. 어느 쪽이 더 맞는지 정해 줄 자료는 찾지 못했습니다. 청효 한우곰탕은 사골 40%와 꼬리 25%를 함께 씁니다.',
  related: ['sagol', 'kkori', 'yangji-vs-kkori', 'grade-gap'],
  blocks: [
    { g4: 1, label: `사골과 꼬리, 같은 달 경락 값 비교 (${AUC_MONTH})`, a: '사골', b: '꼬리', source: AU, rows: [['평균가 (원/kg)', sagol.avg, kkori.avg, num(sagol.avg), num(kkori.avg)], ['최고가 (원/kg)', sagol.max, kkori.max, num(sagol.max), num(kkori.max)], ['경락 두수 (두)', sagol.heads, kkori.heads, num(sagol.heads), num(kkori.heads)]] },
    { table: 1, caption: '사골과 꼬리, 1++ 등급 경락 값', head: ['구분', '사골 1++', '꼬리 1++', '꼬리 ÷ 사골'], rows: [['평균가(원/kg)', num(s1.avg), num(k1.avg), `${(k1.avg / s1.avg).toFixed(1)}배`], ['최고가(원/kg)', num(s1.max), num(k1.max), `${(k1.max / s1.max).toFixed(1)}배`], ['최저가(원/kg)', num(s1.min), num(k1.min), `${(k1.min / s1.min).toFixed(1)}배`], ['경락 두수', `${num(s1.heads)}두`, `${num(k1.heads)}두`, `${(k1.heads / s1.heads).toFixed(1)}배`]], source: AU },
    { p: `같은 달 1++ 등급 기준으로 꼬리의 평균 경락가는 사골의 ${(k1.avg / s1.avg).toFixed(1)}배입니다. 거래 두수는 사골 ${num(s1.heads)}두, 꼬리 ${num(k1.heads)}두로 비슷했습니다.` },
    { p: '사골 국물과 꼬리 국물의 맛을 견준 공공자료는 찾지 못했습니다. 그래서 이 쪽에서는 값과 거래량만 견줍니다. 표의 값은 도매 경매값이라 정육점에서 사는 값과는 다릅니다.' },
    { h2: '등급이 내려가면 차이도 줄어들까요?' },
    { table: 1, caption: `등급별 사골과 꼬리 평균가 (${AUC_MONTH}, 원/kg)`, head: ['등급', '사골', '꼬리', '꼬리 ÷ 사골'], rows: G.slice(0, 4).map(g => { const s = auc('사골', g), k = auc('꼬리', g); return [`${g}등급`, num(s.avg), num(k.avg), `${(k.avg / s.avg).toFixed(1)}배`]; }), source: AU },
    { p: `1++부터 1등급까지는 꼬리가 사골의 약 2.4~2.5배로 비슷했습니다. 2등급에서는 ${(auc('꼬리', '2').avg / auc('사골', '2').avg).toFixed(1)}배로 좁혀졌습니다. 꼬리는 2등급에서 더 내려갔지만, 사골은 2등급(${won(auc('사골', '2').avg)})이 1등급(${won(s3.avg)})보다 오히려 조금 높았기 때문입니다.` },
    { h2: '소 한 마리에서 나오는 양과 금액' },
    { table: 1, caption: `한 두당 거래 무게와 금액 (${AUC_MONTH}, 거래량을 두수로 나눈 계산값)`, head: ['부위', '한 두당 무게', '한 두당 거래 금액'], rows: [['사골', sagol], ['꼬리', kkori]].map(([n, a]) => [n, `${num(a.weight / a.heads, 1)}kg`, won(a.amount / a.heads)]), source: AU },
    { p: `kg당 값만 보면 꼬리가 비싸지만 무게는 사골이 더 나갑니다. 그래도 한 두당 금액은 꼬리가 ${won(kkori.amount / kkori.heads)}, 사골이 ${won(sagol.amount / sagol.heads)}으로 꼬리가 약 ${(kkori.amount / kkori.heads / (sagol.amount / sagol.heads)).toFixed(1)}배였습니다. kg당 값의 차이(약 ${(kkori.avg / sagol.avg).toFixed(1)}배)보다는 작습니다.` },
    { verdict: '둘 중 하나만 써야 하는 것은 아닙니다. 맛은 견준 자료가 없어 어느 쪽이 낫다고 정하지 않습니다. kg당 경락가는 사골이 더 낮았습니다.' },
  ],
  voice: '청효 한우곰탕은 이 질문에 둘 다라고 답합니다. 사골 40%와 꼬리 25%를 섞고 도가니 20%, 모둠뼈 15%를 더합니다. 사골이 가장 큰 몫이고 꼬리가 두 번째입니다. 조미료와 추출물, 분말 없이 한우뼈와 시간으로 맛을 냅니다.',
},
{
  id: 'cmp-yangji-sagol', type: 'cmp', slug: 'yangji-vs-sagol', rel: 'direct', sources: [AU, OW], refs: ['ref-sagol', 'ref-cuts', 'ref-gomguk', 'ref-matsungbun'],
  title: '양지와 사골은 무엇이 다를까요?',
  answer: '사골은 국물을 우려내는 다리뼈이고, 양지는 앞가슴에서 배 아래쪽까지의 살코기입니다. 양지도 오래 끓이면 국물이 진해져 탕거리로 쓰입니다.',
  related: ['yangji', 'sagol', 'yangji-vs-kkori', 'gomtang-4jong'],
  blocks: [
    { g4: 1, label: `양지와 사골, 경락 평균가 비교 (${AUC_MONTH}, 원/kg)`, a: '양지', b: '사골', source: AU, rows: [['전체 등급 평균', yangji.avg, sagol.avg, num(yangji.avg), num(sagol.avg)], ['1++ 등급 평균', y1.avg, s1.avg, num(y1.avg), num(s1.avg)], ['1등급 평균', y3.avg, s3.avg, num(y3.avg), num(s3.avg)]] },
    { table: 1, caption: '양지와 사골의 경락 거래 요약', head: ['구분', '양지', '사골', '양지 ÷ 사골'], rows: [['평균가(원/kg)', num(yangji.avg), num(sagol.avg), `${Math.round(yangji.avg / sagol.avg)}배`], ['경락 두수', `${num(yangji.heads)}두`, `${num(sagol.heads)}두`, `${(yangji.heads / sagol.heads).toFixed(1)}배`], ['최고가(원/kg)', num(yangji.max), num(sagol.max), `${Math.round(yangji.max / sagol.max)}배`], ['최저가(원/kg)', num(yangji.min), num(sagol.min), '—']], source: AU, note: '최저가는 자료의 최저 거래값' },
    { p: `${AUC_MONTH} 평균으로 양지는 사골의 ${Math.round(yangji.avg / sagol.avg)}배 값에 거래됐고, 거래 두수는 양지가 ${(yangji.heads / sagol.heads).toFixed(1)}배 많았습니다. 한 두당 거래 무게는 반대로 사골이 ${num(sagol.weight / sagol.heads, 1)}kg으로 양지 ${num(yangji.weight / yangji.heads, 1)}kg보다 많았습니다.` },
    { p: '한국민족문화대백과사전은 곰국(곰탕)에 쇠머리·사골·도가니·양지머리·내장 등을 함께 섞거나 한 가지만 넣는다고 설명합니다. 사골과 양지를 함께 쓴 곰탕도, 한쪽만 쓴 곰탕도 있을 수 있습니다. 같은 이름이라도 재료가 다를 수 있으니, 고기를 넉넉히 드시고 싶다면 메뉴 설명에서 고기 양을 먼저 확인해 보세요.' },
    { h2: '국물에 우러난 맛 성분은 어느 쪽이 많았을까요?' },
    { p: '두 재료로 끓인 곰국을 나란히 분석한 연구가 있습니다. 1999년 한국식품조리과학회지에 실린 성신여대 연구로, 한우 암소의 양지머리와 사골을 손질법, 불의 세기, 끓인 시간을 바꿔 가며 끓였습니다. 아래는 그 가운데 가장 많이 나온 값입니다.' },
    { table: 1, caption: '양지머리 곰국과 사골 곰국의 맛 성분 최고값 (mg%)', head: ['맛 성분', '양지머리 곰국', '사골 곰국'], rows: [['글루탐산', '8.73 (물에 담근 뒤 약한 불 6시간)', '2.49 (구운 뒤 센 불 6시간)'], ["5'-IMP", '38.37 (데친 뒤 약한 불 5시간)', '1.55 (구운 뒤 센 불 6시간)']], source: 'ref-matsungbun', note: '논문 초록의 값. 청효·지월리 제품을 잰 값이 아닙니다' },
    { p: "글루탐산과 5'-IMP는 감칠맛을 내는 성분입니다. 이 연구에서는 두 성분 모두 양지머리 쪽이 많았습니다. 그런데 성분이 많다고 점수가 꼭 높지는 않았습니다. 양지머리에서 사람들이 전체적으로 가장 좋게 매긴 국물은 물에 담갔다가 센 불로 끓인 쪽이어서, 두 성분이 가장 많이 나온 조건과 달랐습니다." },
    { verdict: '감칠맛 성분은 위 연구에서 양지머리 국물이 더 많았습니다. 사골은 뼈, 양지는 살코기라 kg당 값만으로 어느 쪽이 낫다고 할 수는 없습니다. 둘 다 국물에 쓰는 재료입니다.' },
  ],
  voice: '양지 이야기는 지월리 메밀향의 메뉴에서, 사골 이야기는 청효 한우곰탕의 재료에서 볼 수 있습니다. 지월리 매장에는 곰탕이 두 가지 있는데, 13,000원짜리 기본과 양지를 두 배로 담은 17,000원짜리 특입니다. 고기를 넉넉히 드시고 싶다면 특을 고르시면 됩니다. 청효 한우곰탕의 원재료에서는 사골이 40%로 가장 큰 몫입니다. 매장 정보는 [[@visit|지월리 방문 안내]]에 있습니다.',
  voiceBrand: 'jiwolli',
},
{
  id: 'cmp-yangji-kkori', type: 'cmp', slug: 'yangji-vs-kkori', rel: 'direct', sources: [AU, CO, OW], refs: ['ref-cuts', 'ref-unit'],
  title: '양지와 꼬리, 곰탕에 넣는 두 재료는 값과 성격이 어떻게 다를까요?',
  answer: `경락 평균가는 양지가 kg당 ${won(yangji.avg)}, 꼬리가 ${won(kkori.avg)}으로 양지가 약 ${(yangji.avg / kkori.avg).toFixed(0)}배입니다. 하지만 꼬리가 뼈와 살을 함께 내놓는 재료라는 점이 값 비교를 어렵게 만듭니다.`,
  related: ['yangji', 'kkori', 'yangji-vs-sagol', 'kkori-vs-sagol', 'kkori-vs-yangji-yeongyang'],
  blocks: [
    { g4: 1, label: `양지와 꼬리, 등급별 경락 평균가 (${AUC_MONTH}, 원/kg)`, a: '양지', b: '꼬리', source: AU, rows: [['1++ 등급', y1.avg, k1.avg, num(y1.avg), num(k1.avg)], ['1등급', y3.avg, k3.avg, num(y3.avg), num(k3.avg)], ['전체 등급', yangji.avg, kkori.avg, num(yangji.avg), num(kkori.avg)]] },
    { table: 1, caption: '양지와 꼬리의 경락 거래 요약', head: ['구분', '양지', '꼬리', '큰 쪽'], rows: [['평균가(원/kg)', num(yangji.avg), num(kkori.avg), '양지'], ['경락 두수', `${num(yangji.heads)}두`, `${num(kkori.heads)}두`, '양지'], ['최고가(원/kg)', num(yangji.max), num(kkori.max), '양지'], ['최저가(원/kg)', num(yangji.min), num(kkori.min), '양지']], source: AU },
    { p: `양지의 평균가가 꼬리보다 높지만, 꼬리의 kg당 값에는 뼈 무게도 들어 있고 양지는 살코기여서 그대로 견주기는 어렵습니다. 식품 영양정보에 실린 꼬리의 영양은 [[kkori-vs-yangji-yeongyang|꼬리와 양지 영양 비교]]에 따로 있습니다.` },
    { p: `거래량으로 보면 ${AUC_MONTH} 양지 ${num(yangji.heads)}두에 꼬리 ${num(kkori.heads)}두로 양지가 ${(yangji.heads / kkori.heads).toFixed(1)}배 많았습니다. 두수가 왜 다른지는 이 자료에 나오지 않습니다.` },
    { h2: '등급이 달라도 열한 배 안팎' },
    { table: 1, caption: `등급별 양지와 꼬리 평균가 (${AUC_MONTH}, 원/kg)`, head: ['등급', '양지', '꼬리', '양지 ÷ 꼬리'], rows: G.slice(0, 4).map(g => { const y = auc('양지', g), k = auc('꼬리', g); return [`${g}등급`, num(y.avg), num(k.avg), `${(y.avg / k.avg).toFixed(1)}배`]; }), source: AU },
    { p: `두 부위 모두 등급이 내려갈수록 값이 내려갔습니다. 1++에서 2등급으로 가면 양지는 ${pct2(y1.avg, auc('양지', '2').avg)}%, 꼬리는 ${pct2(k1.avg, auc('꼬리', '2').avg)}% 낮아집니다. 내려가는 폭이 비슷해서 양지가 꼬리의 몇 배인지는 네 등급 모두 10.5~11.0배 사이에 머물렀습니다.` },
    { h2: '한 마리에서 거래된 무게와 금액' },
    { p: `한 두당 거래 무게는 꼬리가 ${num(kkori.weight / kkori.heads, 1)}kg, 양지가 ${num(yangji.weight / yangji.heads, 1)}kg이었습니다. 거래 금액을 두수로 나누면 양지가 ${won(yangji.amount / yangji.heads)}, 꼬리가 ${won(kkori.amount / kkori.heads)}입니다. 무게는 꼬리가 더 나가지만 금액은 양지가 약 ${(yangji.amount / yangji.heads / (kkori.amount / kkori.heads)).toFixed(1)}배입니다.` },
    { p: `가게에서 사는 값은 양지만 자료가 있습니다. 이 자료실이 쓰는 소비자가격 자료는 안심·등심·설도·양지·갈비 다섯 부위만 다루고 꼬리는 없습니다. 10월 양지 소비자가격은 100g에 1++등급 ${won(cons('양지', '1++등급').v[5])}, 1등급 ${won(cons('양지', '1등급').v[5])}이었습니다. 5월부터 10월까지의 흐름은 [[sobija-gagyeok-heureum|소비자가격 비교]]에 있습니다.` },
    { verdict: '청효 한우곰탕 원재료에는 꼬리가 25% 들어가고, 지월리 메밀향의 특 곰탕에는 양지를 두 배로 담습니다. kg당 값만으로 두 재료를 견주기는 어렵습니다.' },
  ],
  voice: '이 표의 두 부위 가운데 청효 한우곰탕의 원재료에 들어가는 것은 꼬리이고, 비율은 25%입니다. 양지는 원재료 목록에 없고, 양지 이야기는 매장 메뉴에 있습니다. 지월리 메밀향 메뉴에는 양지를 두 배로 담은 특 곰탕(17,000원)이 있습니다. 나머지 원재료와 끓이는 순서는 [[@cheonghyo|청효 한우곰탕 소개]]에 있습니다.',
},
{
  id: 'cmp-grade', type: 'cmp', slug: 'grade-gap', rel: 'direct', sources: [AU, OW],
  title: '1++ 등급과 1등급, 국물 부위는 값이 얼마나 다를까요?',
  answer: `${AUC_MONTH} 경락가에서 1++는 1등급보다 사골 약 ${gap('사골')}%, 꼬리 약 ${gap('꼬리')}%, 양지 약 ${gap('양지')}% 높게 거래됐습니다. 구이용은 부위마다 달라 안심은 약 ${gap('안심')}%, 등심은 약 ${gap('등심')}%, 채끝은 약 ${gap('채끝')}%였습니다.`,
  related: ['sagol', 'yangji', 'buwi-gyeongrakga', 'yangji-vs-kkori', 'udun-vs-seoldo', 'sobija-gagyeok-heureum'],
  blocks: [
    { g4: 1, label: `1++ 등급과 1등급의 경락 평균가 (${AUC_MONTH}, 원/kg)`, a: '1++ 등급', b: '1등급', source: AU, rows: [['사골', s1.avg, s3.avg, num(s1.avg), num(s3.avg)], ['꼬리', k1.avg, k3.avg, num(k1.avg), num(k3.avg)], ['양지', y1.avg, y3.avg, num(y1.avg), num(y3.avg)], ['안심', auc('안심', '1++').avg, auc('안심', '1').avg, num(auc('안심', '1++').avg), num(auc('안심', '1').avg)]] },
    { table: 1, caption: '1++ 등급이 1등급보다 높은 정도', head: ['부위', '1++ 평균(원/kg)', '1등급 평균(원/kg)', '1++가 높은 정도'], rows: ['사골', '꼬리', '우족', '잡뼈', '양지', '안심', '등심', '채끝'].map(p => [p, num(auc(p, '1++').avg), num(auc(p, '1').avg), `${gap(p)}%`]), source: AU, note: '안심·등심·채끝은 구이용 비교. 1등급은 거래가 적어(사골 39두, 안심 40두) 참고용' },
    { p: `구이용이라고 다 같지는 않았습니다. 안심은 1++가 1등급보다 ${gap('안심')}% 높아 사골(${gap('사골')}%)·꼬리(${gap('꼬리')}%)와 몇 %포인트 차이에 그쳤지만, 등심은 ${gap('등심')}%, 채끝은 ${gap('채끝')}%로 훨씬 컸습니다. 국물용 뼈도 서로 달라서 잡뼈는 ${gap('잡뼈')}% 높았고, 우족은 1++ ${won(auc('우족', '1++').avg)}, 1등급 ${won(auc('우족', '1').avg)}으로 거의 같았습니다.` },
    { p: `등급이 높아도 값이 오르는 폭이 작다면, 같은 돈으로 더 높은 등급을 고르기가 쉬워진다는 뜻이기도 합니다. 표의 여덟 부위 가운데 등급 차이가 가장 큰 것은 채끝(약 ${gap('채끝')}%)이었습니다. 한 달치 자료라 달마다 순서는 바뀔 수 있습니다.` },
    { verdict: `${AUC_MONTH} 자료에서 1++와 1등급의 값 차이는 국물용이냐 구이용이냐로 나뉘지 않고 부위마다 달랐습니다. 사골과 꼬리는 ${gap('사골')}% 안팎, 구이용 세 부위는 ${gap('안심')}%에서 ${gap('채끝')}% 사이였습니다.` },
  ],
  voice: '청효 한우곰탕은 1++ 등급 한우만 씁니다. 사골, 꼬리, 도가니, 모둠뼈 모두 같은 등급입니다. 뼈 부위는 kg당 값이 낮아서, 같은 비율로 올라도 1++를 고르는 데 더 드는 금액은 구이용 부위보다 작습니다. 다만 청효가 등급을 고른 이유를 따로 밝힌 자료는 없어 여기서는 적지 않습니다. 왜 이 재료를 쓰는지 스스로 설명할 수 있어야 한다는 것이 대표의 기준이고, [[@story|대표 인사]]에 그 말이 있습니다.',
},
];
