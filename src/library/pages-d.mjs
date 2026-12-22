// 2차 공개 묶음(12-12~): 국물 부위 비교 5쪽. 숫자는 모두 경락 자료(data.mjs)에서 계산해 끼운다.
// 부위의 위치·생김새·쓰임처럼 공공 자료로 받치지 못한 설명은 쓰지 않는다(P-01 장부 U-03·U-04 교훈).
// 청효 사실은 대표 확인 사항(2026-12-10)만: 1++ 한우, 사골40·꼬리25·도가니20·모둠뼈15, 무쇠 가마솥 7시간×3=21시간, 조미료·추출물·분말 무첨가, 550g 13,000원.
import { auc, won, num, AUC_MONTH } from './data.mjs';
const AU = 'ekape-hanwoo-auction-2026-10', OW = 'cheonghyo-owner';
const pct = (a, b) => Math.round((a / b - 1) * 100);
const x1 = (a, b) => (a / b).toFixed(1);
const perHead = p => p.weight / p.heads; // 거래 중량 ÷ 경락 두수
const kgHead = p => num(perHead(p), 1);
const P = n => ({ all: auc(n), g1pp: auc(n, '1++'), g1: auc(n, '1') });
const ujok = P('우족'), sagol = P('사골'), jab = P('잡뼈'), satae = P('사태'), yangji = P('양지'), galbi = P('갈비'), kkori = P('꼬리');
// 요약 표: 항목이 줄, 두 부위가 칸 (표 관문은 머리줄 + 3행 이상)
const sumTable = (na, a, nb, b) => ({ head: ['항목', na, nb], rows: [['평균가(원/kg)', num(a.avg), num(b.avg)], ['경락 두수', `${num(a.heads)}두`, `${num(b.heads)}두`], ['거래 중량(kg)', num(a.weight), num(b.weight)], ['한 두당 거래 중량(kg)', kgHead(a), kgHead(b)], ['최고(원/kg)', num(a.max), num(b.max)], ['최저(원/kg)', num(a.min), num(b.min)]] });
const g4rows = (a, b) => [['전체 등급 평균', a.all.avg, b.all.avg, num(a.all.avg), num(b.all.avg)], ['1++ 등급 평균', a.g1pp.avg, b.g1pp.avg, num(a.g1pp.avg), num(b.g1pp.avg)], ['1등급 평균', a.g1.avg, b.g1.avg, num(a.g1.avg), num(b.g1.avg)]];
const NOTE_HEAD = '한 두당 거래 중량 = 거래 중량 ÷ 경락 두수(계산값)';
const gap = p => pct(p.g1pp.avg, p.g1.avg); // 1++가 1등급보다 높은 정도(%)
const gapWord = p => gap(p) >= 0 ? `${gap(p)}% 높았습니다` : `오히려 ${-gap(p)}% 낮았습니다`;

export const pagesD = [
{
  id: 'cmp-ujok-sagol', type: 'cmp', slug: 'ujok-vs-sagol', rel: 'direct', sources: [AU, OW],
  title: '우족과 사골, 경락 시장에서는 어느 쪽이 더 비쌀까요?',
  answer: `${AUC_MONTH} 한우 경락 평균가는 우족이 kg당 ${won(ujok.all.avg)}, 사골이 ${won(sagol.all.avg)}으로 우족이 약 ${x1(ujok.all.avg, sagol.all.avg)}배였습니다. 등급에 따른 값 차이는 우족 쪽이 훨씬 작았습니다.`,
  related: ['sagol', 'kkori-vs-ujok', 'jappyeo-vs-sagol', 'buwi-gyeongrakga', 'ujok-vs-jappyeo'],
  blocks: [
    { g4: 1, label: `우족과 사골의 경락 평균가 (${AUC_MONTH}, 원/kg)`, a: '우족', b: '사골', source: AU, rows: g4rows(ujok, sagol) },
    { table: 1, caption: `우족과 사골의 경락 거래 요약 (${AUC_MONTH})`, ...sumTable('우족', ujok.all, '사골', sagol.all), source: AU, note: NOTE_HEAD },
    { h2: '값은 우족, 무게는 사골' },
    { p: `같은 달 경락 두수는 우족 ${num(ujok.all.heads)}두, 사골 ${num(sagol.all.heads)}두로 거의 같았습니다. 그런데 거래된 무게는 사골이 ${num(sagol.all.weight)}kg으로 우족 ${num(ujok.all.weight)}kg의 약 ${x1(sagol.all.weight, ujok.all.weight)}배였습니다. 한 두당으로 나누면 사골은 ${kgHead(sagol.all)}kg, 우족은 ${kgHead(ujok.all)}kg이 거래된 셈입니다. kg당 값은 우족이 높고, 한 두당 거래 무게는 사골이 많다는 뜻입니다.` },
    { p: `등급을 나눠 보면 차이가 더 분명합니다. 사골은 1++ 등급이 1등급보다 ${gapWord(sagol)}. 우족은 1++ 등급 ${won(ujok.g1pp.avg)}, 1등급 ${won(ujok.g1.avg)}으로 1++가 ${gapWord(ujok)}. 이 달 자료만 보면 우족은 등급이 값을 거의 가르지 않았습니다. 다만 1등급 우족은 ${num(ujok.g1.heads)}두뿐이라 한 달 숫자로 단정하기는 이릅니다.` },
    { p: `최저가와 최고가의 폭도 봐 둘 만합니다. 사골은 kg당 ${won(sagol.all.min)}부터 ${won(sagol.all.max)}까지, 우족은 ${won(ujok.all.min)}부터 ${won(ujok.all.max)}까지 거래됐습니다. 두 부위 모두 낮은 값과 높은 값이 몇 배씩 벌어져 있어, 평균 한 줄만으로 실제 사는 값을 짐작하기는 어렵습니다.` },
    { verdict: `${AUC_MONTH} 경락가로는 우족이 kg당 약 ${x1(ujok.all.avg, sagol.all.avg)}배 비쌌고, 사골은 한 두당 거래 무게가 약 ${x1(perHead(sagol.all), perHead(ujok.all))}배 많았습니다. 등급에 따른 값 차이는 사골 쪽에서 더 컸습니다.` },
  ],
  voice: `이 쪽의 두 뼈 가운데 청효가 쓰는 것은 사골 하나입니다. 우족은 청효 원재료 표에 이름이 없고, 사골은 국물에 쓰는 뼈에서 가장 큰 몫을 맡습니다. 우족이 kg당 더 비싸다고 해서 국물에 더 낫다는 근거는 이 경락 자료에 없습니다. 경락가는 값을 보여 줄 뿐 맛을 재지 않습니다. 끓이는 방식은 [[@cheonghyo|청효 한우곰탕 소개]]에 정리해 두었습니다.`,
},
{
  id: 'cmp-jappyeo-sagol', type: 'cmp', slug: 'jappyeo-vs-sagol', rel: 'direct', sources: [AU, OW],
  title: '잡뼈와 사골은 값과 등급 차이가 어떻게 다를까요?',
  answer: `${AUC_MONTH} 경락 평균가는 사골 kg당 ${won(sagol.all.avg)}, 잡뼈 ${won(jab.all.avg)}으로 사골이 약 ${pct(sagol.all.avg, jab.all.avg)}% 높았습니다. 1++와 1등급의 값 차이는 잡뼈가 ${gap(jab)}%로 사골 ${gap(sagol)}%보다 컸습니다.`,
  related: ['sagol', 'ujok-vs-sagol', 'grade-gap', 'buwi-gyeongrakga', 'ujok-vs-jappyeo', 'kkori-vs-jappyeo'],
  blocks: [
    { g4: 1, label: `잡뼈와 사골의 경락 평균가 (${AUC_MONTH}, 원/kg)`, a: '잡뼈', b: '사골', source: AU, rows: g4rows(jab, sagol) },
    { table: 1, caption: `잡뼈와 사골의 경락 거래 요약 (${AUC_MONTH})`, ...sumTable('잡뼈', jab.all, '사골', sagol.all), source: AU, note: NOTE_HEAD },
    { h2: '거래 규모는 거의 쌍둥이' },
    { p: `두 부위는 거래 규모가 놀랄 만큼 비슷했습니다. 경락 두수는 잡뼈 ${num(jab.all.heads)}두, 사골 ${num(sagol.all.heads)}두이고, 거래 무게도 ${num(jab.all.weight)}kg과 ${num(sagol.all.weight)}kg으로 거의 같습니다. 한 두당으로 나누면 잡뼈 ${kgHead(jab.all)}kg, 사골 ${kgHead(sagol.all)}kg입니다. 규모가 이렇게 비슷한데도 kg당 값은 사골이 ${won(sagol.all.avg - jab.all.avg)} 더 높게 매겨졌습니다.` },
    { p: `등급별로 보면 잡뼈의 값이 등급을 더 많이 탑니다. 잡뼈 1++ 등급은 ${won(jab.g1pp.avg)}, 1등급은 ${won(jab.g1.avg)}으로 1++가 ${gapWord(jab)}. 같은 기준으로 사골은 ${gap(sagol)}% 차이였습니다. 그래서 1++ 등급끼리 비교하면 사골과 잡뼈의 값 차이는 ${won(sagol.g1pp.avg - jab.g1pp.avg)}으로 줄고, 1등급끼리는 ${won(sagol.g1.avg - jab.g1.avg)}으로 벌어집니다.` },
    { p: `최저가는 잡뼈가 kg당 ${won(jab.all.min)}, 사골이 ${won(sagol.all.min)}까지 내려갔고, 최고가는 ${won(jab.all.max)}과 ${won(sagol.all.max)}으로 거의 같았습니다. 두 부위 모두 평균보다 두 배 넘게 높은 값에 팔린 거래가 있었습니다. 같은 이름의 뼈라도 거래마다 값이 크게 갈렸고, 그 이유는 자료에 나오지 않습니다.` },
    { verdict: `값은 사골이 조금 높고 거래 규모는 둘이 거의 같습니다. 1++ 등급을 고른다면 두 뼈의 값 차이는 더 작아집니다.` },
  ],
  voice: `청효 한우곰탕 국물에 쓰는 뼈의 15%는 모둠뼈입니다. 경락 자료의 '잡뼈'와 청효의 '모둠뼈'가 같은 구성인지는 확인한 자료가 없어서, 이 쪽에서는 둘을 같은 것으로 보지 않았습니다. 확인된 사실은 사골 40%가 가장 크고 꼬리 25%, 도가니 20%가 뒤따른다는 것, 그리고 조미료·추출물·분말을 넣지 않는다는 것입니다. 사골 이야기는 [[sagol|사골 쪽]]에 더 있습니다.`,
},
{
  id: 'cmp-satae-yangji', type: 'cmp', slug: 'satae-vs-yangji', rel: 'direct', sources: [AU, OW], refs: ['ref-cuts', 'ref-uses'],
  title: '사태와 양지, 국거리 고기는 값이 얼마나 차이 날까요?',
  answer: `${AUC_MONTH} 경락 평균가는 양지가 kg당 ${won(yangji.all.avg)}, 사태가 ${won(satae.all.avg)}으로 양지가 약 ${x1(yangji.all.avg, satae.all.avg)}배였습니다. 거래 두수는 양지가 약 ${x1(yangji.all.heads, satae.all.heads)}배 많았습니다.`,
  related: ['yangji', 'galbi-vs-satae', 'yangji-vs-sagol', 'buwi-gyeongrakga', 'satae-vs-sagol', 'galbi-vs-yangji'],
  blocks: [
    { g4: 1, label: `사태와 양지의 경락 평균가 (${AUC_MONTH}, 원/kg)`, a: '사태', b: '양지', source: AU, rows: g4rows(satae, yangji) },
    { table: 1, caption: `사태와 양지의 경락 거래 요약 (${AUC_MONTH})`, ...sumTable('사태', satae.all, '양지', yangji.all), source: AU, note: NOTE_HEAD },
    { h2: '양지는 값의 폭이 넓다' },
    { p: `가장 눈에 띄는 것은 값의 폭입니다. 사태는 kg당 ${won(satae.all.min)}에서 ${won(satae.all.max)} 사이에서 거래됐지만, 양지는 ${won(yangji.all.min)}에서 ${won(yangji.all.max)}까지 벌어졌습니다. 양지의 최고가는 사태 최고가의 약 ${Math.round(yangji.all.max / satae.all.max)}배입니다. 같은 '양지'라는 이름 아래 값이 아주 다른 고기가 함께 거래된다는 뜻으로 읽을 수 있습니다.` },
    { p: `등급의 영향도 다릅니다. 양지는 1++ 등급이 1등급보다 ${gapWord(yangji)}. 사태는 ${gapWord(satae)}. 거래 두수는 양지 ${num(yangji.all.heads)}두, 사태 ${num(satae.all.heads)}두인데, 한 두당 거래 무게는 사태 ${kgHead(satae.all)}kg, 양지 ${kgHead(yangji.all)}kg으로 오히려 사태가 많았습니다.` },
    { p: `kg당 값만 보면 사태는 양지의 절반에 못 미칩니다. 다만 경락가는 도매 경매값이라, 정육점 값에도 같은 비율로 나타나는지는 이 자료로 알 수 없습니다.` },
    { p: '쓰임은 겹칩니다. 농촌진흥청은 국이나 탕에 알맞은 부위로 양지와 사태를 모두 꼽습니다. 몸에서의 위치는 다릅니다. 양지는 앞가슴에서 배 아래쪽까지의 살코기이고, 사태는 다리 오금에 붙은 고기로 앞사태·뒷사태·뭉치사태·아롱사태·상박살로 나뉩니다. 경락 자료에는 양지와 사태가 부위 이름 하나씩으로만 나와, 이렇게 나뉜 고기별 값은 알 수 없습니다.' },
    { verdict: `${AUC_MONTH} 경락가로 양지는 사태의 약 ${x1(yangji.all.avg, satae.all.avg)}배였고 값의 폭도 훨씬 넓었습니다.` },
  ],
  voice: `지월리 메밀향은 경기도 광주시 초월읍에서 면을 직접 뽑는 막국수 집이고, 메뉴 가운데 한우 사골 물막국수가 있습니다. 이름 그대로 사골 국물을 쓰는 메뉴라 이 쪽의 사태·양지와는 결이 다릅니다. 들기름·참기름·황태비빔·비빔 막국수와 함께 [[@jiwolli|지월리 메밀향 소개]]에서 볼 수 있습니다.`,
  voiceBrand: 'jiwolli',
},
{
  id: 'cmp-galbi-satae', type: 'cmp', slug: 'galbi-vs-satae', rel: 'direct', sources: [AU, OW],
  title: '갈비와 사태는 kg당 값이 비슷한데, 무엇이 다를까요?',
  answer: `${AUC_MONTH} 경락 평균가는 갈비 kg당 ${won(galbi.all.avg)}, 사태 ${won(satae.all.avg)}으로 차이가 ${Math.abs(pct(galbi.all.avg, satae.all.avg))}% 남짓이었습니다. 대신 거래 규모는 갈비가 훨씬 컸습니다.`,
  related: ['satae-vs-yangji', 'buwi-gyeongrakga', 'grade-gap', 'yangji', 'kkori-vs-galbi'],
  blocks: [
    { g4: 1, label: `갈비와 사태의 경락 평균가 (${AUC_MONTH}, 원/kg)`, a: '갈비', b: '사태', source: AU, rows: g4rows(galbi, satae) },
    { table: 1, caption: `갈비와 사태의 경락 거래 요약 (${AUC_MONTH})`, ...sumTable('갈비', galbi.all, '사태', satae.all), source: AU, note: NOTE_HEAD },
    { h2: '값은 같아도 규모가 다르다' },
    { p: `갈비는 이 달 ${num(galbi.all.heads)}두, ${num(galbi.all.weight)}kg이 거래됐습니다. 사태는 ${num(satae.all.heads)}두, ${num(satae.all.weight)}kg입니다. 두수로는 약 ${x1(galbi.all.heads, satae.all.heads)}배, 무게로는 약 ${x1(galbi.all.weight, satae.all.weight)}배 차이입니다. 한 두당 거래 무게도 갈비 ${kgHead(galbi.all)}kg, 사태 ${kgHead(satae.all)}kg으로 갈비가 많았습니다. 거래 금액으로 치면 갈비가 사태의 약 ${x1(galbi.all.amount, satae.all.amount)}배였습니다.` },
    { p: `1++와 1등급만 견주면 차이는 갈비 쪽이 작았습니다. 갈비는 1++ 등급이 1등급보다 ${gapWord(galbi)}. 사태는 ${gapWord(satae)}. 1++와 1등급에서는 두 부위의 값이 kg당 1,000원 안쪽으로 붙어 있었지만, 2등급에서는 갈비 ${won(auc('갈비', '2').avg)}, 사태 ${won(auc('사태', '2').avg)}으로 사태가 더 높았습니다.` },
    { p: `kg당 값이 비슷하다고 해서 같은 돈으로 같은 양의 고기를 얻는다는 뜻은 아닙니다. 경락 자료의 무게는 거래된 부분육의 무게이고, 손질 뒤 먹을 수 있는 살의 양은 이 자료에 나오지 않습니다. 그래서 이 쪽에서는 값과 거래 규모까지만 견줍니다.` },
    { verdict: `${AUC_MONTH} 경락가로 갈비와 사태는 kg당 값이 거의 같았고, 거래 규모는 갈비가 약 ${x1(galbi.all.weight, satae.all.weight)}배 컸습니다. 값만으로는 둘을 가르기 어렵습니다.` },
  ],
  voice: `경락가는 도매 고기값이라 완성된 곰탕의 값과 바로 견줄 수 없습니다. 청효 한우곰탕 한 봉은 550g에 13,000원이고, 1++ 한우 뼈를 무쇠 가마솥에서 21시간 끓인 국물로 만든 곰탕의 값입니다. 조미료·추출물·분말은 넣지 않습니다. 국물에 쓰는 뼈의 비율은 [[@cheonghyo|청효 한우곰탕 소개]]에서 볼 수 있습니다.`,
},
{
  id: 'cmp-kkori-ujok', type: 'cmp', slug: 'kkori-vs-ujok', rel: 'direct', sources: [AU, OW],
  title: '꼬리와 우족, 뼈 부위 가운데 어느 쪽이 더 비쌀까요?',
  answer: `${AUC_MONTH} 경락 평균가는 꼬리 kg당 ${won(kkori.all.avg)}, 우족 ${won(ujok.all.avg)}으로 꼬리가 약 ${x1(kkori.all.avg, ujok.all.avg)}배였습니다. 1++는 1등급보다 꼬리가 ${gap(kkori)}% 높았고, 우족은 ${-gap(ujok)}% 낮았습니다.`,
  related: ['kkori', 'ujok-vs-sagol', 'kkori-vs-sagol', 'kkorigomtang', 'kkori-vs-jappyeo'],
  blocks: [
    { g4: 1, label: `꼬리와 우족의 경락 평균가 (${AUC_MONTH}, 원/kg)`, a: '꼬리', b: '우족', source: AU, rows: g4rows(kkori, ujok) },
    { table: 1, caption: `꼬리와 우족의 경락 거래 요약 (${AUC_MONTH})`, ...sumTable('꼬리', kkori.all, '우족', ujok.all), source: AU, note: NOTE_HEAD },
    { h2: '두수는 비슷하고 값은 약 1.7배' },
    { p: `꼬리 ${num(kkori.all.heads)}두, 우족 ${num(ujok.all.heads)}두로 거래된 소의 수는 거의 같았습니다. 거래 무게는 꼬리 ${num(kkori.all.weight)}kg, 우족 ${num(ujok.all.weight)}kg으로 꼬리가 약 ${x1(kkori.all.weight, ujok.all.weight)}배였습니다. 한 두당으로는 꼬리 ${kgHead(kkori.all)}kg, 우족 ${kgHead(ujok.all)}kg입니다. 값과 무게가 함께 높다 보니 거래 금액은 꼬리가 우족의 약 ${x1(kkori.all.amount, ujok.all.amount)}배였습니다.` },
    { p: `등급에 따른 값 차이는 두 부위가 달랐습니다. 꼬리는 1++ 등급이 ${won(kkori.g1pp.avg)}, 1등급이 ${won(kkori.g1.avg)}으로 1++가 ${gapWord(kkori)}. 우족은 1++가 ${gapWord(ujok)}. 이 달 우족은 1++와 1등급의 값이 거의 같았습니다.` },
    { p: `최고가로 보면 꼬리는 kg당 ${won(kkori.all.max)}, 우족은 ${won(auc('우족').max)}까지 거래됐습니다. 최저가는 꼬리 ${won(kkori.all.min)}, 우족 ${won(ujok.all.min)}입니다. 최저가가 평균보다 한참 낮아, 평균 한 줄만으로 실제 거래값을 짐작하기는 어렵습니다.` },
    { verdict: `${AUC_MONTH} 경락가로 꼬리는 우족보다 kg당 약 ${x1(kkori.all.avg, ujok.all.avg)}배 비쌌습니다. 1++와 1등급의 값 차이는 꼬리에서만 뚜렷했습니다.` },
  ],
  voice: `청효 한우곰탕에서 꼬리는 국물에 쓰는 뼈의 25%로, 사골 다음으로 큰 몫입니다. 우족은 원재료 표에 없습니다. 꼬리를 포함한 네 가지 뼈는 모두 1++ 한우이고, 7시간씩 세 번 끓이는 동안 국물이 됩니다. 꼬리의 등급별 경락가는 [[kkori|꼬리 쪽]]에 표로 있습니다.`,
},
];
