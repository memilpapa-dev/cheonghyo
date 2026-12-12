// 부위 4쪽 + 비교 4쪽. 글 속 숫자는 전부 data.mjs 에서 읽어 끼운다. 청효 사실은 대표 확인 사항(2026-12-10)만.
import { auc, cons, won, num, AUC_MONTH } from './data.mjs';
const AU = 'ekape-hanwoo-auction-2026-10', CO = 'ekape-hanwoo-consumer-2026', OW = 'cheonghyo-owner';
const G = ['1++', '1+', '1', '2', '3'];
const rowsFor = part => G.map(g => { try { const a = auc(part, g); return [`${g}등급`, `${num(a.heads)}두`, num(a.avg), num(a.max), num(a.min)]; } catch { return null; } }).filter(Boolean);
const head = ['등급', '경락 두수', '평균가(원/kg)', '최고(원/kg)', '최저(원/kg)'];
const pct = (a, b) => Math.round((a / b - 1) * 100);
const sagol = auc('사골'), kkori = auc('꼬리'), yangji = auc('양지'), ansim = auc('안심'), jabppyeo = auc('잡뼈'), ujok = auc('우족'), satae = auc('사태');
const s1 = auc('사골', '1++'), s3 = auc('사골', '1'), k1 = auc('꼬리', '1++'), k3 = auc('꼬리', '1'), y1 = auc('양지', '1++'), y3 = auc('양지', '1');
export const pagesA = [
{
  id: 'cut-sagol', type: 'cut', slug: 'sagol', rel: 'direct', sources: [AU, OW],
  title: '사골은 소의 어느 부위이고, 곰탕에서 어떤 몫을 할까요?',
  answer: '사골은 소의 다리뼈로, 곰탕과 사골국의 국물을 내는 대표 재료입니다. 청효 한우곰탕에서는 원재료의 40%를 차지합니다.',
  related: ['kkori', 'kkori-vs-sagol', 'buwi-gyeongrakga', 'gomtang-4jong'],
  blocks: [
    { map: 1, label: '사골의 위치', on: [0, 2], names: [['앞다리 뼈'], [], ['뒷다리 뼈']], cap: '사골은 앞다리와 뒷다리의 긴 뼈입니다. 몸통 쪽 고기 부위와는 거래도 따로 이루어집니다.' },
    { h2: '경락 시장에서 본 사골' },
    { p: `${AUC_MONTH} 한우 경락 시장에서 사골은 ${num(sagol.heads)}두 단위로 거래됐고, 평균 가격은 kg당 ${won(sagol.avg)}이었습니다. 같은 시장의 양지는 ${won(yangji.avg)}, 구이용 안심은 ${won(ansim.avg)}이니, 뼈 부위는 살코기 부위와 값의 자릿수가 다릅니다. 이 숫자는 도매 경매값이라 정육점이나 온라인 소매가와는 다르고, 뼈와 살코기를 같은 잣대로 비교할 수도 없다는 점을 먼저 알아 두면 좋습니다.` },
    { table: 1, caption: `사골 등급별 경락가격 (${AUC_MONTH})`, head, rows: rowsFor('사골'), source: AU, note: '3등급은 1두라 참고용' },
    { p: `등급 사이의 차이도 눈에 띕니다. 1++ 사골의 평균은 kg당 ${won(s1.avg)}이고 1등급은 ${won(s3.avg)}으로, 1++ 쪽이 약 ${pct(s1.avg, s3.avg)}% 높습니다. 구이용 부위에서 등급 간 값이 크게 벌어지는 것과 달리 뼈 부위의 값 차이는 작은 편입니다.` },
    { usage: 1, usage: ['곰탕과 사골국: 뼈 속 골수와 연골에서 우러난 성분이 국물의 바탕이 되는 부위입니다. 오래 끓이는 일이 전제입니다.', '떡국·만둣국·수제비의 밑국물: 맑고 구수한 국물이 필요한 음식의 바탕 국물로 널리 쓰입니다.', '여러 번 우리는 재료: 한 번 끓인 뼈에 물을 다시 부어 끓이는 방식으로 국물을 여러 번 얻기도 합니다.'] },
    { ratio: 1, label: '청효 한우곰탕 원재료 비율: 사골 40%, 꼬리 25%, 도가니 20%, 모둠뼈 15%', rows: [['사골', 40], ['꼬리', 25], ['도가니', 20], ['모둠뼈', 15]] },
  ],
  voice: '청효 한우곰탕은 1++ 한우의 사골 40%, 꼬리 25%, 도가니 20%, 모둠뼈 15%로 끓입니다. 이 가운데 사골이 가장 큰 몫입니다. 무쇠 가마솥에서 7시간씩 세 번, 모두 21시간을 끓인 뒤 식혀서 굳은 기름을 걷어 냅니다. 한 봉은 550g이며 [[@cheonghyo|청효 한우곰탕 소개]]에서 만드는 과정을 볼 수 있습니다.',
},
{
  id: 'cut-kkori', type: 'cut', slug: 'kkori', rel: 'direct', sources: [AU, OW],
  title: '꼬리는 어떤 부위이고, 사골과는 국물 맛이 어떻게 다를까요?',
  answer: '꼬리는 소의 꼬리뼈와 그 둘레의 힘줄·살로, 뼈 사이사이에 고기가 붙어 있어 국물에 깊이를 더하는 부위입니다.',
  related: ['sagol', 'kkori-vs-sagol', 'kkorigomtang', 'buwi-gyeongrakga'],
  blocks: [
    { map: 1, label: '꼬리의 위치', on: [2], names: [[], [], ['꼬리뼈와 둘레 살']], cap: '꼬리는 소의 맨 뒤쪽입니다. 마디진 뼈마다 힘줄과 살이 붙어 있습니다.' },
    { h2: '경락 시장에서 본 꼬리' },
    { p: `${AUC_MONTH} 경락 시장에서 꼬리는 ${num(kkori.heads)}두가 거래됐고 평균 가격은 kg당 ${won(kkori.avg)}이었습니다. 같은 달 사골 평균 ${won(sagol.avg)}의 약 ${(kkori.avg / sagol.avg).toFixed(1)}배이고, 우족 ${won(ujok.avg)}, 잡뼈 ${won(jabppyeo.avg)}보다도 높아 국물용 뼈 부위 가운데 값이 가장 높은 편에 속합니다. 뼈만이 아니라 살코기와 힘줄이 함께 붙어 있다는 점이 값에 반영된 것으로 볼 수 있습니다.` },
    { table: 1, caption: `꼬리 등급별 경락가격 (${AUC_MONTH})`, head, rows: rowsFor('꼬리'), source: AU, note: '높은 등급이라고 항상 값이 높지는 않음' },
    { p: `등급별로 보면 1++ 꼬리는 kg당 ${won(k1.avg)}, 1등급은 ${won(k3.avg)}입니다. 1++ 쪽이 약 ${pct(k1.avg, k3.avg)}% 높게 거래됐습니다. 같은 달 꼬리의 경락 두수는 ${num(kkori.heads)}두로, 한 마리에 하나뿐인 부위지만 안심(${num(ansim.heads)}두)보다 적지 않았습니다.` },
    { usage: ['꼬리곰탕: 토막 낸 꼬리를 오래 끓여 뼈와 고기를 함께 먹는 국물 요리입니다.', '곰탕의 깊이 더하기: 사골 위주의 국물에 꼬리를 섞으면 고기에서 나오는 맛이 보태집니다.', '찜과 수육: 연골과 힘줄이 부드러워질 때까지 삶거나 쪄서 먹기도 합니다.'] },
  ],
  voice: '청효 한우곰탕에서 꼬리는 원재료의 25%입니다. 사골 40%에 이어 두 번째로 큰 몫이고, 도가니 20%와 모둠뼈 15%가 그 뒤를 잇습니다. 한우 1++ 등급 재료를 무쇠 가마솥에 넣고 7시간씩 세 번 끓이는 동안 꼬리의 맛이 국물에 배어 나옵니다. 조미료·추출물·분말은 넣지 않습니다.',
},
{
  id: 'cut-yangji', type: 'cut', slug: 'yangji', rel: 'direct', sources: [AU, CO, OW],
  title: '양지는 어떤 부위이고, 곰탕에 넣는 고기로 왜 많이 쓰일까요?',
  answer: '양지는 소의 가슴에서 배 쪽에 걸친 부위로, 오래 삶으면 결을 따라 부드럽게 찢어져 곰탕과 국밥의 고기로 많이 쓰입니다.',
  related: ['yangji-vs-sagol', 'yangji-vs-kkori', 'yangji-haejangguk', 'buwi-gyeongrakga'],
  blocks: [
    { map: 1, label: '양지의 위치', on: [0, 1], names: [['양지머리(가슴)'], ['업진살 등 배 쪽'], []], cap: '양지는 앞가슴의 양지머리부터 배 쪽의 업진살까지 이어지는 넓은 부위입니다.' },
    { h2: '경락과 소비자 시장의 양지' },
    { p: `${AUC_MONTH} 경락 시장에서 양지는 ${num(yangji.heads)}두로, 한우 대분할 가운데 거래 두수가 가장 많았습니다. 평균 가격은 kg당 ${won(yangji.avg)}이고 가장 높게 거래된 값은 ${won(yangji.max)}에 이릅니다. 같은 부위 안에서도 양지머리와 업진살처럼 값이 다른 조각이 섞여 있어 최고와 최저의 폭이 큽니다.` },
    { table: 1, caption: `양지 등급별 경락가격 (${AUC_MONTH})`, head, rows: rowsFor('양지'), source: AU },
    { g3: 1, label: '양지 소비자가격, 5월부터 10월까지', months: cons('양지', '1++등급').months, series: [{ name: '1++등급', v: cons('양지', '1++등급').v }, { name: '1등급', v: cons('양지', '1등급').v }], source: CO, unit: '원(100g 기준 소비자가격)' },
    { p: `소비자가격은 경락가격과 별개로 움직입니다. 5월부터 10월까지 1++ 양지의 소비자가격은 ${num(cons('양지', '1++등급').v[0])}원에서 ${num(cons('양지', '1++등급').v[5])}원으로 바뀌었습니다. 같은 기간 1등급은 ${num(cons('양지', '1등급').v[0])}원에서 ${num(cons('양지', '1등급').v[5])}원이었습니다.` },
    { usage: ['곰탕과 설렁탕의 고기: 오래 삶은 뒤 얇게 썰어 국물 위에 올립니다.', '육개장과 해장국: 삶아서 결대로 찢어 국물 요리의 건더기로 씁니다.', '국물 내기: 고기 자체에서도 국물 맛이 우러나 뼈 국물과 섞어 쓰기도 합니다.'] },
  ],
  voice: '지월리 메밀향 매장의 곰탕 메뉴는 기본 13,000원과, 양지를 두 배로 담은 특 17,000원 두 가지입니다. 같은 곰탕에서 양지의 양만 늘린 것이니 값 차이 4,000원은 고기의 몫이라고 볼 수 있습니다. 청효 한우곰탕을 끓이는 곳이 직접 운영하는 매장의 메뉴이고, 매장 안내는 [[@visit|지월리 메밀향 방문 안내]]에 있습니다.',
},
{
  id: 'cut-prices', type: 'cut', slug: 'buwi-gyeongrakga', rel: 'direct', sources: [AU, OW],
  title: '한우 15개 부위, 경락가는 얼마나 차이 날까요?',
  answer: `경락 시장에서 가장 비싼 부위와 가장 싼 뼈 부위는 약 ${Math.round(auc('특수부위').avg / auc('잡뼈').avg)}배 차이가 납니다. 곰탕에 쓰는 사골·꼬리는 아래쪽에 있습니다.`,
  related: ['sagol', 'kkori', 'yangji', 'grade-gap'],
  blocks: [
    { map: 1, label: '대분할 부위의 위치', on: [0, 1, 2], names: [['목심', '앞다리', '양지', '사태'], ['등심', '채끝', '안심', '갈비'], ['우둔', '설도']], cap: '구이·국거리용 대분할 부위가 몸의 어디쯤에 있는지를 크게 세 칸으로 나눈 그림입니다. 뼈 부위(사골·우족·꼬리·잡뼈)는 따로 거래됩니다.' },
    (() => { const parts = ['특수부위', '안심', '채끝', '등심', '양지', '앞다리', '우둔', '목심', '설도', '사태', '갈비', '꼬리', '우족', '사골', '잡뼈'].map(p => [p, auc(p).avg]).sort((a, b) => b[1] - a[1]);
      return { g5: 1, label: `한우 부위별 경락 평균가 (${AUC_MONTH}, 원/kg)`, rows: parts.map(([p, v]) => [p, v, num(v), ['사골', '꼬리'].includes(p)]), source: AU, note: '막대 길이는 가장 비싼 부위 기준' }; })(),
    { p: `위 그림에서 굵은 막대가 곰탕에 쓰이는 사골과 꼬리입니다. ${AUC_MONTH} 평균으로 가장 높은 특수부위는 kg당 ${won(auc('특수부위').avg)}, 안심은 ${won(ansim.avg)}이고, 가장 낮은 잡뼈는 ${won(jabppyeo.avg)}이었습니다. 구이용 상위 세 부위와 뼈 부위 사이에는 값이 수십 배의 간격이 있습니다.` },
    { table: 1, caption: `국물에 많이 쓰는 부위의 경락가격 (${AUC_MONTH})`, head: ['부위', '경락 두수', '평균가(원/kg)', '최고(원/kg)', '최저(원/kg)'], rows: ['양지', '사태', '꼬리', '우족', '사골', '잡뼈'].map(p => { const a = auc(p); return [p, `${num(a.heads)}두`, num(a.avg), num(a.max), num(a.min)]; }), source: AU },
    { p: '경락가격은 도매 경매에서 정해진 값이어서 정육점·마트·식당에서 받는 값과는 다릅니다. 또 같은 부위라도 등급과 상태에 따라 값이 갈리므로, 이 표는 부위 사이의 상대적인 위치를 보는 용도로 읽는 것이 알맞습니다.' },
    { usage: ['구이·스테이크용: 안심·채끝·등심처럼 값이 높은 부위가 여기에 속합니다.', '국거리와 찜: 양지·사태·갈비처럼 오래 끓여야 부드러워지는 부위입니다.', '국물용 뼈: 사골·꼬리·우족·잡뼈는 곰탕과 탕 종류의 국물을 냅니다.'], h: '부위를 쓰임새로 나누면' },
  ],
  voice: '청효 한우곰탕의 재료는 이 목록에서 값이 높은 위쪽이 아니라 아래쪽에 있는 뼈 부위입니다. 구이용 부위를 고른 것이 아니라 오래 끓여야 제맛이 나는 부위를 고른 것이고, 그 대신 불 앞에서 보내는 시간이 깁니다. 무쇠 가마솥에서 7시간씩 세 번 끓이니 모두 21시간입니다. 각 뼈가 어느 비율로 들어가는지는 [[sagol|사골 쪽]]에, 제품 이야기는 [[@cheonghyo|청효 한우곰탕 소개]]에 적었습니다.',
},
{
  id: 'cmp-kkori-sagol', type: 'cmp', slug: 'kkori-vs-sagol', rel: 'direct', sources: [AU, OW],
  title: '꼬리와 사골 중 곰탕 국물에는 무엇이 더 맞을까요?',
  answer: '두 부위는 경쟁이 아니라 역할이 다릅니다. 사골은 뼈에서 나오는 구수한 바탕을, 꼬리는 살과 힘줄에서 나오는 깊이를 맡습니다.',
  related: ['sagol', 'kkori', 'yangji-vs-kkori', 'grade-gap'],
  blocks: [
    { g4: 1, label: `사골과 꼬리, 같은 달 경락 값 비교 (${AUC_MONTH})`, a: '사골', b: '꼬리', source: AU, rows: [['평균가 (원/kg)', sagol.avg, kkori.avg, num(sagol.avg), num(kkori.avg)], ['최고가 (원/kg)', sagol.max, kkori.max, num(sagol.max), num(kkori.max)], ['경락 두수 (두)', sagol.heads, kkori.heads, num(sagol.heads), num(kkori.heads)]] },
    { table: 1, caption: '사골과 꼬리, 1++ 등급 경락 값', head: ['구분', '사골 1++', '꼬리 1++', '꼬리 ÷ 사골'], rows: [['평균가(원/kg)', num(s1.avg), num(k1.avg), `${(k1.avg / s1.avg).toFixed(1)}배`], ['최고가(원/kg)', num(s1.max), num(k1.max), `${(k1.max / s1.max).toFixed(1)}배`], ['최저가(원/kg)', num(s1.min), num(k1.min), `${(k1.min / s1.min).toFixed(1)}배`], ['경락 두수', `${num(s1.heads)}두`, `${num(k1.heads)}두`, `${(k1.heads / s1.heads).toFixed(1)}배`]], source: AU },
    { p: `같은 달 1++ 등급 기준으로 꼬리의 평균 경락가는 사골의 ${(k1.avg / s1.avg).toFixed(1)}배입니다. 거래 두수는 비슷해서(사골 ${num(s1.heads)}두, 꼬리 ${num(k1.heads)}두) 값의 차이는 공급량보다 부위의 성격에서 온다고 볼 수 있습니다. 꼬리는 뼈에 살과 힘줄이 붙어 있고, 사골은 뼈 중심입니다.` },
    { p: '맛의 차이를 숫자로 재 둔 공공자료는 없어서, 여기서는 일반적으로 알려진 성격만 적습니다. 사골 국물은 뼈에서 나오는 구수한 맛이 바탕이 되고, 꼬리를 섞으면 고기에서 나오는 맛이 더해진다고들 이야기합니다. 어느 쪽이 더 낫다고 가르기보다 비율을 어떻게 섞느냐의 문제에 가깝습니다.' },
    { verdict: '곰탕 한 솥에는 둘 다 쓰는 편이 흔하고, 사골을 바탕으로 두고 꼬리를 더하는 구성이 널리 쓰입니다. 한 가지만 고른다면 국물의 구수한 바탕을 원하면 사골, 고기의 깊이를 원하면 꼬리입니다.' },
  ],
  voice: '청효 한우곰탕은 이 질문에 둘 다라고 답합니다. 사골 40%와 꼬리 25%를 섞고 도가니 20%, 모둠뼈 15%를 더해 한 솥에 끓입니다. 사골이 바탕이 되고 꼬리가 두 번째로 큰 몫을 하는 비율이며, 두 재료의 비율 차이 15%포인트가 곧 청효가 정한 순서입니다. 조미료와 추출물, 분말 없이 한우뼈와 시간으로 맛을 냅니다.',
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
  voice: '지월리 메밀향 매장의 곰탕은 이 두 몫이 메뉴에서 갈립니다. 기본 곰탕은 13,000원이고, 양지를 두 배로 담은 특 곰탕은 17,000원입니다. 국물은 같은 청효 한우곰탕이고 고기의 양만 다르니, 값의 4,000원 차이가 곧 양지 한 몫의 값입니다. 청효가 뼈를 21시간 끓이는 일과 매장이 고기를 얹는 일은 서로 다른 일입니다. 매장 정보는 [[@visit|지월리 방문 안내]]에 있습니다.',
  voiceBrand: 'jiwolli',
},
{
  id: 'cmp-yangji-kkori', type: 'cmp', slug: 'yangji-vs-kkori', rel: 'direct', sources: [AU, OW],
  title: '양지와 꼬리, 곰탕에 넣는 두 재료는 값과 성격이 어떻게 다를까요?',
  answer: `경락 평균가는 양지가 kg당 ${won(yangji.avg)}, 꼬리가 ${won(kkori.avg)}으로 양지가 약 ${(yangji.avg / kkori.avg).toFixed(0)}배입니다. 하지만 꼬리가 뼈와 살을 함께 내놓는 재료라는 점이 값 비교를 어렵게 만듭니다.`,
  related: ['yangji', 'kkori', 'yangji-vs-sagol', 'kkori-vs-sagol'],
  blocks: [
    { g4: 1, label: `양지와 꼬리, 등급별 경락 평균가 (${AUC_MONTH}, 원/kg)`, a: '양지', b: '꼬리', source: AU, rows: [['1++ 등급', y1.avg, k1.avg, num(y1.avg), num(k1.avg)], ['1등급', y3.avg, k3.avg, num(y3.avg), num(k3.avg)], ['전체 등급', yangji.avg, kkori.avg, num(yangji.avg), num(kkori.avg)]] },
    { table: 1, caption: '양지와 꼬리의 경락 거래 요약', head: ['구분', '양지', '꼬리', '큰 쪽'], rows: [['평균가(원/kg)', num(yangji.avg), num(kkori.avg), '양지'], ['경락 두수', `${num(yangji.heads)}두`, `${num(kkori.heads)}두`, '양지'], ['최고가(원/kg)', num(yangji.max), num(kkori.max), '양지'], ['최저가(원/kg)', num(yangji.min), num(kkori.min), '꼬리']], source: AU },
    { p: `양지의 평균가가 꼬리보다 높지만, 두 재료는 가격표의 단위만 같을 뿐 쓰임이 다릅니다. 꼬리는 kg당 ${won(kkori.avg)}에 뼈와 힘줄과 살이 함께 들어 있어 먹을 수 있는 몫과 국물에 녹아드는 몫이 섞여 있습니다. 양지는 거의 살코기라 삶아 건져 먹는 몫이 대부분입니다.` },
    { p: `거래량으로 보면 ${AUC_MONTH} 양지 ${num(yangji.heads)}두에 꼬리 ${num(kkori.heads)}두로 양지가 ${(yangji.heads / kkori.heads).toFixed(1)}배 많았습니다. 값이 낮은 쪽인 꼬리가 오히려 두수가 적은 것은 한 마리에서 얻을 수 있는 꼬리가 하나뿐이라는 부위의 성격 때문입니다.` },
    { verdict: '곰탕 국물의 깊이를 위한 재료로는 꼬리를, 국물 위에 올릴 고기로는 양지를 떠올리면 됩니다. 한 그릇 안에서 두 재료는 서로를 대신하지 않습니다.' },
  ],
  voice: '청효 한우곰탕의 확인된 원재료 비율은 사골 40%, 꼬리 25%, 도가니 20%, 모둠뼈 15%이고, 양지는 이 비율에 나오지 않습니다. 양지를 얼마나 쓰는지는 확인된 자료가 없어 적지 않습니다. 확인된 것은 지월리 메밀향 매장의 메뉴에 양지를 두 배로 담은 특 곰탕(17,000원)이 있다는 사실입니다. 제품 이야기는 [[@cheonghyo|청효 한우곰탕 소개]]에서 볼 수 있습니다.',
},
{
  id: 'cmp-grade', type: 'cmp', slug: 'grade-gap', rel: 'direct', sources: [AU, OW],
  title: '1++ 등급과 1등급, 국물 부위는 값이 얼마나 다를까요?',
  answer: `${AUC_MONTH} 경락가에서 1++는 1등급보다 사골 약 ${pct(s1.avg, s3.avg)}%, 꼬리 약 ${pct(k1.avg, k3.avg)}%, 양지 약 ${pct(y1.avg, y3.avg)}%, 안심 약 ${pct(auc('안심', '1++').avg, auc('안심', '1').avg)}% 높게 거래됐습니다. 국물용 부위와 구이용 부위의 등급 차이는 비슷한 수준이었습니다.`,
  related: ['sagol', 'yangji', 'buwi-gyeongrakga', 'yangji-vs-kkori'],
  blocks: [
    { g4: 1, label: `1++ 등급과 1등급의 경락 평균가 (${AUC_MONTH}, 원/kg)`, a: '1++ 등급', b: '1등급', source: AU, rows: [['사골', s1.avg, s3.avg, num(s1.avg), num(s3.avg)], ['꼬리', k1.avg, k3.avg, num(k1.avg), num(k3.avg)], ['양지', y1.avg, y3.avg, num(y1.avg), num(y3.avg)], ['안심', auc('안심', '1++').avg, auc('안심', '1').avg, num(auc('안심', '1++').avg), num(auc('안심', '1').avg)]] },
    { table: 1, caption: '1++ 등급이 1등급보다 높은 정도', head: ['부위', '1++ 평균(원/kg)', '1등급 평균(원/kg)', '1++가 높은 정도'], rows: [['사골', num(s1.avg), num(s3.avg), `${pct(s1.avg, s3.avg)}%`], ['꼬리', num(k1.avg), num(k3.avg), `${pct(k1.avg, k3.avg)}%`], ['양지', num(y1.avg), num(y3.avg), `${pct(y1.avg, y3.avg)}%`], ['안심', num(auc('안심', '1++').avg), num(auc('안심', '1').avg), `${pct(auc('안심', '1++').avg, auc('안심', '1').avg)}%`]], source: AU, note: '비교용으로 안심을 함께 둠' },
    { p: `표의 맨 아래 안심은 구이용 부위의 예입니다. 안심은 1++가 1등급보다 ${pct(auc('안심', '1++').avg, auc('안심', '1').avg)}% 높아서, 국물용 부위인 사골(${pct(s1.avg, s3.avg)}%)·꼬리(${pct(k1.avg, k3.avg)}%)와 몇 %포인트 차이에 그쳤습니다. 등급은 근내지방(마블링) 등을 기준으로 매기지만, 이번 달 자료에서는 구이용이라고 등급 차이가 눈에 띄게 커지지는 않았습니다.` },
    { p: `등급이 높아도 값이 오르는 폭이 작다면, 같은 돈으로 더 높은 등급을 고르기가 쉬워진다는 뜻이기도 합니다. 네 부위 가운데 등급 차이가 가장 큰 것은 양지(약 ${pct(y1.avg, y3.avg)}%)였습니다. 한 달치 자료라 달마다 순서는 바뀔 수 있습니다.` },
    { verdict: `${AUC_MONTH} 자료로는 국물용 부위도 구이용 부위도 1++가 1등급보다 20% 안팎 비쌌습니다. 등급을 고를 때 드는 값의 차이는 부위보다 kg당 값 자체의 크기가 좌우합니다.` },
  ],
  voice: '청효 한우곰탕은 1++ 등급 한우만 씁니다. 사골, 꼬리, 도가니, 모둠뼈 모두 같은 등급입니다. 뼈 부위는 kg당 값이 낮아서, 같은 비율로 올라도 1++를 고르는 데 더 드는 금액은 구이용 부위보다 작습니다. 다만 청효가 등급을 고른 이유를 따로 밝힌 자료는 없어 여기서는 적지 않습니다. 왜 이 재료를 쓰는지 스스로 설명할 수 있어야 한다는 것이 대표의 기준이고, [[@story|대표 인사]]에 그 말이 있습니다.',
},
];
