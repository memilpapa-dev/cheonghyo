// 부위 4쪽 + 비교 4쪽. 글 속 숫자는 전부 data.mjs 에서 읽어 끼운다. 청효 사실은 대표 확인 사항(2026-12-10)만.
import { auc, cons, kfic, won, num, AUC_MONTH } from './data.mjs';
const AU = 'ekape-hanwoo-auction-2026-10', CO = 'ekape-hanwoo-consumer-2026', OW = 'cheonghyo-owner', KF = 'kfic-nutrition';
const kt = kfic('소 부산물, 꼬리, 생것');
const G = ['1++', '1+', '1', '2', '3'];
const rowsFor = part => G.map(g => { try { const a = auc(part, g); return [`${g}등급`, `${num(a.heads)}두`, num(a.avg), num(a.max), num(a.min)]; } catch { return null; } }).filter(Boolean);
const head = ['등급', '경락 두수', '평균가(원/kg)', '최고(원/kg)', '최저(원/kg)'];
const pct = (a, b) => Math.round((a / b - 1) * 100);
const sagol = auc('사골'), kkori = auc('꼬리'), yangji = auc('양지'), ansim = auc('안심'), jabppyeo = auc('잡뼈'), ujok = auc('우족'), satae = auc('사태');
// 1++가 1등급보다 높은 정도(%). 음수면 1등급이 더 높다
const gap = part => pct(auc(part, '1++').avg, auc(part, '1').avg);
const s1 = auc('사골', '1++'), s3 = auc('사골', '1'), k1 = auc('꼬리', '1++'), k3 = auc('꼬리', '1'), y1 = auc('양지', '1++'), y3 = auc('양지', '1');
export const pagesA = [
{
  id: 'cut-sagol', type: 'cut', slug: 'sagol', rel: 'direct', sources: [AU, OW], refs: ['ref-sagol', 'ref-tteokguk'],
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
  ],
  voice: '청효 한우곰탕은 1++ 한우의 사골 40%, 꼬리 25%, 도가니 20%, 모둠뼈 15%로 끓입니다. 이 가운데 사골이 가장 큰 몫입니다. 무쇠 가마솥에서 7시간씩 세 번, 모두 21시간을 끓인 뒤 식혀서 굳은 기름을 걷어 냅니다. 한 봉은 550g이며 [[@cheonghyo|청효 한우곰탕 소개]]에서 만드는 과정을 볼 수 있습니다.',
},
{
  id: 'cut-kkori', type: 'cut', slug: 'kkori', rel: 'direct', sources: [AU, KF, OW], refs: ['ref-gomguk'],
  title: '꼬리는 어떤 부위이고, 사골과는 무엇이 다를까요?',
  answer: '꼬리는 소의 맨 뒤쪽 부위이고, 사골은 앞다리와 뒷다리 뼈입니다. 꼬리는 꼬리곰탕의 주재료이며, 청효 한우곰탕에서는 원재료의 25%를 차지합니다.',
  related: ['sagol', 'kkori-vs-sagol', 'kkorigomtang', 'buwi-gyeongrakga', 'kkori-vs-yangji-yeongyang', 'kkori-vs-galbi'],
  blocks: [
    { map: 1, label: '꼬리의 위치', on: [2], names: [[], [], ['꼬리']], cap: '꼬리는 소의 맨 뒤쪽입니다.' },
    { h2: '경락 시장에서 본 꼬리' },
    { p: `${AUC_MONTH} 경락 시장에서 꼬리는 ${num(kkori.heads)}두가 거래됐고 평균 가격은 kg당 ${won(kkori.avg)}이었습니다. 같은 달 사골 평균 ${won(sagol.avg)}의 약 ${(kkori.avg / sagol.avg).toFixed(1)}배이고, 우족 ${won(ujok.avg)}, 잡뼈 ${won(jabppyeo.avg)}보다도 높아 국물용 뼈 부위 가운데 값이 가장 높은 편에 속합니다. 식품 영양정보에서 꼬리 생것 100g에는 단백질 ${num(kt.protein, 1)}g, 지방 ${num(kt.fat, 1)}g이 들어 있어, 뼈만 있는 부위가 아닙니다.` },
    { table: 1, caption: `꼬리 등급별 경락가격 (${AUC_MONTH})`, head, rows: rowsFor('꼬리'), source: AU, note: '높은 등급이라고 항상 값이 높지는 않음' },
    { p: `등급별로 보면 1++ 꼬리는 kg당 ${won(k1.avg)}, 1등급은 ${won(k3.avg)}입니다. 1++ 쪽이 약 ${pct(k1.avg, k3.avg)}% 높게 거래됐습니다. 같은 달 꼬리의 경락 두수는 ${num(kkori.heads)}두였습니다.` },
    { usage: ['꼬리곰탕: 소의 꼬리를 주재료로 끓입니다. 100g당 영양은 [[kkorigomtang|꼬리곰탕 쪽]]에 있습니다.', '여러 재료와 함께 끓이는 곰국: 한국민족문화대백과사전은 옛 요리책 『시의전서』의 곰국에 다리뼈·사태·도가니 등과 함께 꼬리가 들어간다고 적고 있습니다.', '청효 한우곰탕: 사골 40%에 꼬리 25%를 함께 씁니다.'] },
  ],
  voice: '청효 한우곰탕에서 꼬리는 원재료의 25%입니다. 사골 40%에 이어 두 번째로 큰 몫이고, 도가니 20%와 모둠뼈 15%가 그 뒤를 잇습니다. 한우 1++ 등급 재료를 무쇠 가마솥에 넣고 7시간씩 세 번 끓입니다. 조미료·추출물·분말은 넣지 않습니다.',
},
{
  id: 'cut-yangji', type: 'cut', slug: 'yangji', rel: 'direct', sources: [AU, CO, OW], refs: ['ref-cuts', 'ref-uses', 'ref-yangji', 'ref-tteok', 'ref-unit'],
  title: '양지는 어떤 부위이고, 어떤 국물 요리에 쓰일까요?',
  answer: '양지는 소의 앞가슴에서 배 아래쪽까지 걸친 살코기입니다. 오래 끓이면 국물이 진해져 탕거리로 쓰입니다.',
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
  voice: '청효 한우곰탕의 재료 가운데 사골과 꼬리는 이 목록에서 값이 낮은 아래쪽에 있습니다. 도가니는 이번 경락 자료에 따로 나오지 않아 값을 싣지 못했습니다. 청효가 쓰는 모둠뼈가 자료의 잡뼈와 같은 구성인지도 확인한 기록이 없어 잇지 않았습니다. 각 뼈가 어느 비율로 들어가는지는 [[sagol|사골 쪽]]에, 제품 이야기는 [[@cheonghyo|청효 한우곰탕 소개]]에 적었습니다.',
},
{
  id: 'cmp-kkori-sagol', type: 'cmp', slug: 'kkori-vs-sagol', rel: 'direct', sources: [AU, KF, OW], refs: ['ref-sagol'],
  title: '꼬리와 사골 중 곰탕 국물에는 무엇이 더 맞을까요?',
  answer: '하나만 맞는 답은 없습니다. 사골은 다리뼈이고, 꼬리는 뼈만 있지 않고 먹는 살도 있는 부위입니다. 청효 한우곰탕은 사골 40%와 꼬리 25%를 함께 씁니다.',
  related: ['sagol', 'kkori', 'yangji-vs-kkori', 'grade-gap'],
  blocks: [
    { g4: 1, label: `사골과 꼬리, 같은 달 경락 값 비교 (${AUC_MONTH})`, a: '사골', b: '꼬리', source: AU, rows: [['평균가 (원/kg)', sagol.avg, kkori.avg, num(sagol.avg), num(kkori.avg)], ['최고가 (원/kg)', sagol.max, kkori.max, num(sagol.max), num(kkori.max)], ['경락 두수 (두)', sagol.heads, kkori.heads, num(sagol.heads), num(kkori.heads)]] },
    { table: 1, caption: '사골과 꼬리, 1++ 등급 경락 값', head: ['구분', '사골 1++', '꼬리 1++', '꼬리 ÷ 사골'], rows: [['평균가(원/kg)', num(s1.avg), num(k1.avg), `${(k1.avg / s1.avg).toFixed(1)}배`], ['최고가(원/kg)', num(s1.max), num(k1.max), `${(k1.max / s1.max).toFixed(1)}배`], ['최저가(원/kg)', num(s1.min), num(k1.min), `${(k1.min / s1.min).toFixed(1)}배`], ['경락 두수', `${num(s1.heads)}두`, `${num(k1.heads)}두`, `${(k1.heads / s1.heads).toFixed(1)}배`]], source: AU },
    { p: `같은 달 1++ 등급 기준으로 꼬리의 평균 경락가는 사골의 ${(k1.avg / s1.avg).toFixed(1)}배입니다. 거래 두수는 사골 ${num(s1.heads)}두, 꼬리 ${num(k1.heads)}두로 비슷했습니다. 식품 영양정보에서 꼬리 생것 100g에는 단백질 ${num(kt.protein, 1)}g, 지방 ${num(kt.fat, 1)}g이 들어 있어, 뼈만 있는 부위가 아닙니다.` },
    { p: '두 국물의 맛을 견준 공공자료는 찾지 못했습니다. 그래서 어느 쪽 국물이 더 맛있다고 적지 않습니다. 이 쪽에서 견줄 수 있는 것은 값과 생김새입니다. 표의 값은 도매 경매값이라 정육점에서 사는 값과는 다릅니다.' },
    { verdict: '한 솥에 둘을 섞어 끓일 수도 있습니다. 한 가지만 고른다면 값이 낮은 쪽은 사골, 건져 먹을 살이 있는 쪽은 꼬리입니다.' },
  ],
  voice: '청효 한우곰탕은 이 질문에 둘 다라고 답합니다. 사골 40%와 꼬리 25%를 섞고 도가니 20%, 모둠뼈 15%를 더해 한 솥에 끓입니다. 사골이 가장 큰 몫이고 꼬리가 두 번째입니다. 조미료와 추출물, 분말 없이 한우뼈와 시간으로 맛을 냅니다.',
},
{
  id: 'cmp-yangji-sagol', type: 'cmp', slug: 'yangji-vs-sagol', rel: 'direct', sources: [AU, OW],
  title: '양지와 사골은 곰탕에서 어떻게 역할이 갈릴까요?',
  answer: '사골은 국물을 내는 뼈이고 양지는 국물 위에 올리는 고기입니다. 곰탕 한 그릇에서 둘은 서로 다른 일을 합니다.',
  related: ['yangji', 'sagol', 'yangji-vs-kkori', 'gomtang-4jong'],
  blocks: [
    { g4: 1, label: `양지와 사골, 경락 평균가 비교 (${AUC_MONTH}, 원/kg)`, a: '양지', b: '사골', source: AU, rows: [['전체 등급 평균', yangji.avg, sagol.avg, num(yangji.avg), num(sagol.avg)], ['1++ 등급 평균', y1.avg, s1.avg, num(y1.avg), num(s1.avg)], ['1등급 평균', y3.avg, s3.avg, num(y3.avg), num(s3.avg)]] },
    { table: 1, caption: '양지와 사골의 경락 거래 요약', head: ['구분', '양지', '사골', '양지 ÷ 사골'], rows: [['평균가(원/kg)', num(yangji.avg), num(sagol.avg), `${Math.round(yangji.avg / sagol.avg)}배`], ['경락 두수', `${num(yangji.heads)}두`, `${num(sagol.heads)}두`, `${(yangji.heads / sagol.heads).toFixed(1)}배`], ['최고가(원/kg)', num(yangji.max), num(sagol.max), `${Math.round(yangji.max / sagol.max)}배`], ['최저가(원/kg)', num(yangji.min), num(sagol.min), '—']], source: AU, note: '최저가는 자료의 최저 거래값' },
    { p: `${AUC_MONTH} 평균으로 양지는 사골의 ${Math.round(yangji.avg / sagol.avg)}배 값에 거래됐고, 거래 두수는 양지가 ${(yangji.heads / sagol.heads).toFixed(1)}배 많았습니다. 양지는 한 마리에서 나오는 양이 많고 값도 높은 살코기 부위이고, 사골은 뼈입니다. 두 재료는 같은 솥에서 만나도 국물과 건더기라는 다른 자리를 맡습니다.` },
    { p: '그래서 곰탕 값이 달라지는 지점도 둘이 다릅니다. 국물을 내는 뼈의 양과 끓이는 시간은 국물의 진하기에 닿고, 얹는 양지의 양은 한 그릇의 고기 양에 닿습니다. 같은 이름의 곰탕이라도 어디에 힘을 주었는지에 따라 구성이 달라질 수 있어, 메뉴를 고를 때는 국물과 고기 중 무엇을 더 원하는지를 먼저 정하면 편합니다.' },
    { verdict: '국물의 진하기를 원하면 뼈의 구성과 끓인 시간을, 한 그릇의 푸짐함을 원하면 양지의 양을 보세요. 둘을 하나로 견줄 수는 없습니다.' },
  ],
  voice: '양지 이야기는 지월리 메밀향의 메뉴에서, 사골 이야기는 청효 한우곰탕의 재료에서 볼 수 있습니다. 지월리 매장에는 곰탕이 두 가지 있는데, 13,000원짜리 기본과 양지를 두 배로 담은 17,000원짜리 특입니다. 고기를 넉넉히 드시고 싶다면 특을 고르시면 됩니다. 청효 한우곰탕의 원재료에서는 사골이 40%로 가장 큰 몫입니다. 매장 정보는 [[@visit|지월리 방문 안내]]에 있습니다.',
  voiceBrand: 'jiwolli',
},
{
  id: 'cmp-yangji-kkori', type: 'cmp', slug: 'yangji-vs-kkori', rel: 'direct', sources: [AU, KF, OW], refs: ['ref-cuts'],
  title: '양지와 꼬리, 곰탕에 넣는 두 재료는 값과 성격이 어떻게 다를까요?',
  answer: `경락 평균가는 양지가 kg당 ${won(yangji.avg)}, 꼬리가 ${won(kkori.avg)}으로 양지가 약 ${(yangji.avg / kkori.avg).toFixed(0)}배입니다. 하지만 꼬리가 뼈와 살을 함께 내놓는 재료라는 점이 값 비교를 어렵게 만듭니다.`,
  related: ['yangji', 'kkori', 'yangji-vs-sagol', 'kkori-vs-sagol', 'kkori-vs-yangji-yeongyang'],
  blocks: [
    { g4: 1, label: `양지와 꼬리, 등급별 경락 평균가 (${AUC_MONTH}, 원/kg)`, a: '양지', b: '꼬리', source: AU, rows: [['1++ 등급', y1.avg, k1.avg, num(y1.avg), num(k1.avg)], ['1등급', y3.avg, k3.avg, num(y3.avg), num(k3.avg)], ['전체 등급', yangji.avg, kkori.avg, num(yangji.avg), num(kkori.avg)]] },
    { table: 1, caption: '양지와 꼬리의 경락 거래 요약', head: ['구분', '양지', '꼬리', '큰 쪽'], rows: [['평균가(원/kg)', num(yangji.avg), num(kkori.avg), '양지'], ['경락 두수', `${num(yangji.heads)}두`, `${num(kkori.heads)}두`, '양지'], ['최고가(원/kg)', num(yangji.max), num(kkori.max), '양지'], ['최저가(원/kg)', num(yangji.min), num(kkori.min), '꼬리']], source: AU },
    { p: `양지의 평균가가 꼬리보다 높지만, 두 재료는 가격표의 단위만 같을 뿐 쓰임이 다릅니다. 꼬리는 kg당 ${won(kkori.avg)}에 뼈 무게까지 들어 있습니다. 식품 영양정보의 꼬리 생것 100g에는 단백질 ${num(kt.protein, 1)}g, 지방 ${num(kt.fat, 1)}g이 있어 먹는 살도 있는 부위입니다. 양지는 앞가슴에서 배 아래쪽까지의 살코기입니다.` },
    { p: `거래량으로 보면 ${AUC_MONTH} 양지 ${num(yangji.heads)}두에 꼬리 ${num(kkori.heads)}두로 양지가 ${(yangji.heads / kkori.heads).toFixed(1)}배 많았습니다. 두수가 왜 다른지는 이 자료에 나오지 않습니다.` },
    { verdict: '청효 한우곰탕 원재료에는 꼬리가 25% 들어가고, 지월리 메밀향의 특 곰탕에는 양지를 두 배로 담습니다. kg당 값만 보고 한쪽을 다른 쪽으로 바꿔 쓸 재료는 아닙니다.' },
  ],
  voice: '청효 한우곰탕의 확인된 원재료 비율은 사골 40%, 꼬리 25%, 도가니 20%, 모둠뼈 15%이고, 양지는 이 비율에 나오지 않습니다. 양지를 얼마나 쓰는지는 확인된 자료가 없어 적지 않습니다. 확인된 것은 지월리 메밀향 매장의 메뉴에 양지를 두 배로 담은 특 곰탕(17,000원)이 있다는 사실입니다. 제품 이야기는 [[@cheonghyo|청효 한우곰탕 소개]]에서 볼 수 있습니다.',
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
