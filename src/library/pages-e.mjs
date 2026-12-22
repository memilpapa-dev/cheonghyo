// 3차 공개 묶음(12-13): 국물 부위 비교 5쪽. 규칙은 pages-d.mjs 와 같다(숫자는 경락 자료에서 계산, 근거 없는 설명 금지).
import { auc, won, num, AUC_MONTH } from './data.mjs';
const AU = 'ekape-hanwoo-auction-2026-10', OW = 'cheonghyo-owner';
const pct = (a, b) => Math.round((a / b - 1) * 100);
const x1 = (a, b) => (a / b).toFixed(1);
const perHead = p => p.weight / p.heads;
const kgHead = p => num(perHead(p), 1);
const eok = n => n >= 1e8 ? `${(n / 1e8).toFixed(1)}억 원` : `${num(Math.round(n / 1e4))}만 원`;
const P = n => ({ all: auc(n), g1pp: auc(n, '1++'), g1: auc(n, '1') });
const sagol = P('사골'), jab = P('잡뼈'), satae = P('사태'), yangji = P('양지'), galbi = P('갈비'), kkori = P('꼬리'), ujok = P('우족');
const sumTable = (na, a, nb, b) => ({ head: ['항목', na, nb], rows: [['평균가(원/kg)', num(a.avg), num(b.avg)], ['경락 두수', `${num(a.heads)}두`, `${num(b.heads)}두`], ['거래 중량(kg)', num(a.weight), num(b.weight)], ['거래 금액', eok(a.amount), eok(b.amount)], ['한 두당 거래 중량(kg)', kgHead(a), kgHead(b)], ['최고(원/kg)', num(a.max), num(b.max)], ['최저(원/kg)', num(a.min), num(b.min)]] });
const g4rows = (a, b) => [['전체 등급 평균', a.all.avg, b.all.avg, num(a.all.avg), num(b.all.avg)], ['1++ 등급 평균', a.g1pp.avg, b.g1pp.avg, num(a.g1pp.avg), num(b.g1pp.avg)], ['1등급 평균', a.g1.avg, b.g1.avg, num(a.g1.avg), num(b.g1.avg)]];
const NOTE = '한 두당 거래 중량 = 거래 중량 ÷ 경락 두수(계산값). 거래 금액은 자료의 경락 금액 합계';
const gap = p => pct(p.g1pp.avg, p.g1.avg);

export const pagesE = [
{
  id: 'cmp-kkori-jappyeo', type: 'cmp', slug: 'kkori-vs-jappyeo', rel: 'direct', sources: [AU, OW],
  title: '꼬리와 잡뼈, 같은 뼈인데 값은 왜 이렇게 다를까요?',
  answer: `${AUC_MONTH} 경락 평균가는 꼬리 kg당 ${won(kkori.all.avg)}, 잡뼈 ${won(jab.all.avg)}으로 꼬리가 약 ${x1(kkori.all.avg, jab.all.avg)}배였습니다. 무게는 잡뼈가 더 많이 거래됐지만 거래 금액은 꼬리가 약 ${x1(kkori.all.amount, jab.all.amount)}배 컸습니다.`,
  related: ['kkori', 'jappyeo-vs-sagol', 'kkori-vs-ujok', 'buwi-gyeongrakga'],
  blocks: [
    { g4: 1, label: `꼬리와 잡뼈의 경락 평균가 (${AUC_MONTH}, 원/kg)`, a: '꼬리', b: '잡뼈', source: AU, rows: g4rows(kkori, jab) },
    { table: 1, caption: `꼬리와 잡뼈의 경락 거래 요약 (${AUC_MONTH})`, ...sumTable('꼬리', kkori.all, '잡뼈', jab.all), source: AU, note: NOTE },
    { h2: '무게와 금액이 거꾸로 간다' },
    { p: `두 부위의 경락 두수는 꼬리 ${num(kkori.all.heads)}두, 잡뼈 ${num(jab.all.heads)}두로 사실상 같습니다. 거래 무게는 잡뼈가 ${num(jab.all.weight)}kg으로 꼬리 ${num(kkori.all.weight)}kg보다 많았고, 한 두당으로는 잡뼈 ${kgHead(jab.all)}kg, 꼬리 ${kgHead(kkori.all)}kg이었습니다. 그런데 거래 금액은 꼬리 ${eok(kkori.all.amount)}, 잡뼈 ${eok(jab.all.amount)}으로 순서가 뒤집힙니다. kg당 값의 차이가 무게의 차이보다 훨씬 컸기 때문입니다.` },
    { p: `등급이 값에 주는 영향은 잡뼈 쪽이 컸습니다. 잡뼈는 1++ 등급 ${won(jab.g1pp.avg)}, 1등급 ${won(jab.g1.avg)}으로 ${gap(jab)}% 차이가 났고, 꼬리는 1++ ${won(kkori.g1pp.avg)}, 1등급 ${won(kkori.g1.avg)}으로 ${gap(kkori)}% 차이였습니다. 값 자체가 낮은 잡뼈는 비율로는 크게 움직여도 kg당 금액으로는 ${won(jab.g1pp.avg - jab.g1.avg)} 차이에 그칩니다. 꼬리는 비율이 작아도 ${won(kkori.g1pp.avg - kkori.g1.avg)}이 벌어집니다.` },
    { p: `최저가 쪽을 보면 잡뼈는 kg당 ${won(jab.all.min)}, 꼬리는 ${won(kkori.all.min)}까지 내려간 거래가 있었습니다. 평균에서 한참 떨어진 값이라, 평균만 보고 실제 사는 값을 짐작하기는 어렵다는 점은 두 부위 모두 같습니다.` },
    { verdict: `${AUC_MONTH} 경락가로 꼬리는 잡뼈의 약 ${x1(kkori.all.avg, jab.all.avg)}배였습니다. 무게는 잡뼈, 돈은 꼬리 쪽으로 더 많이 오갔습니다.` },
  ],
  voice: `청효 한우곰탕을 이루는 네 가지 뼈 가운데 꼬리는 25%로 두 번째입니다. 가장 큰 사골 40%와 합치면 원재료의 3분의 2 가까이가 됩니다. 나머지는 도가니 20%와 모둠뼈 15%입니다. 꼬리의 등급별 표는 [[kkori|꼬리 쪽]]에, 제품 이야기는 [[@cheonghyo|청효 한우곰탕 소개]]에 있습니다.`,
},
{
  id: 'cmp-ujok-jappyeo', type: 'cmp', slug: 'ujok-vs-jappyeo', rel: 'direct', sources: [AU, OW],
  title: '우족과 잡뼈, kg당 값과 거래 금액은 어떻게 다를까요?',
  answer: `${AUC_MONTH} 경락 평균가는 우족 kg당 ${won(ujok.all.avg)}, 잡뼈 ${won(jab.all.avg)}으로 우족이 약 ${x1(ujok.all.avg, jab.all.avg)}배였습니다. 하지만 거래 무게가 두 배 넘게 많았던 잡뼈가 거래 금액에서는 앞섰습니다.`,
  related: ['ujok-vs-sagol', 'kkori-vs-jappyeo', 'jappyeo-vs-sagol', 'grade-gap'],
  blocks: [
    { g4: 1, label: `우족과 잡뼈의 경락 평균가 (${AUC_MONTH}, 원/kg)`, a: '우족', b: '잡뼈', source: AU, rows: g4rows(ujok, jab) },
    { table: 1, caption: `우족과 잡뼈의 경락 거래 요약 (${AUC_MONTH})`, ...sumTable('우족', ujok.all, '잡뼈', jab.all), source: AU, note: NOTE },
    { h2: 'kg당은 우족, 전체 금액은 잡뼈' },
    { p: `우족은 ${num(ujok.all.heads)}두에서 ${num(ujok.all.weight)}kg, 잡뼈는 ${num(jab.all.heads)}두에서 ${num(jab.all.weight)}kg이 거래됐습니다. 한 두당으로 나누면 우족 ${kgHead(ujok.all)}kg, 잡뼈 ${kgHead(jab.all)}kg으로 잡뼈가 약 ${x1(perHead(jab.all), perHead(ujok.all))}배입니다. 그래서 kg당 값은 우족이 높아도 한 달 거래 금액은 잡뼈 ${eok(jab.all.amount)}, 우족 ${eok(ujok.all.amount)}으로 잡뼈가 더 컸습니다.` },
    { p: `등급별로 보면 두 부위는 정반대입니다. 우족은 1++ 등급 ${won(ujok.g1pp.avg)}, 1등급 ${won(ujok.g1.avg)}으로 등급에 따른 차이가 ${gap(ujok)}%였습니다. 잡뼈는 같은 비교에서 ${gap(jab)}%가 났습니다. 1등급끼리 놓으면 우족이 잡뼈의 약 ${x1(ujok.g1.avg, jab.g1.avg)}배, 1++ 등급끼리는 약 ${x1(ujok.g1pp.avg, jab.g1pp.avg)}배로, 등급이 높을수록 두 부위의 값이 가까워졌습니다.` },
    { p: `이 쪽의 숫자는 모두 한 달치 도매 경매 기록입니다. 정육점이나 온라인에서 파는 값에는 손질과 유통 비용이 더해지고, 달마다 거래 규모도 바뀝니다. 그래서 두 부위의 순서가 다음 달에도 그대로일지는 다음 자료가 나와야 알 수 있습니다.` },
    { verdict: `${AUC_MONTH} 자료로 우족은 kg당 값이 높고, 잡뼈는 거래 무게와 금액이 컸습니다. 등급을 높일수록 두 뼈의 값 차이는 줄었습니다.` },
  ],
  voice: `청효 원재료 가운데 도가니는 20%를 차지합니다. 다만 이번 경락 자료에는 도가니가 따로 한 줄로 나오지 않아서, 이 사이트에서는 도가니의 경락가를 싣지 않았습니다. 자료가 없는 숫자를 비슷한 부위로 짐작해 채우지 않는 것이 이 자료실의 원칙입니다. 청효의 원재료 비율은 [[sagol|사골 쪽]]의 막대 그림에서 볼 수 있습니다.`,
},
{
  id: 'cmp-galbi-yangji', type: 'cmp', slug: 'galbi-vs-yangji', rel: 'direct', sources: [AU, OW],
  title: '갈비와 양지, 거래 금액은 비슷한데 무엇이 다를까요?',
  answer: `${AUC_MONTH} 경락 평균가는 양지 kg당 ${won(yangji.all.avg)}, 갈비 ${won(galbi.all.avg)}으로 양지가 약 ${x1(yangji.all.avg, galbi.all.avg)}배였습니다. 거꾸로 거래 무게는 갈비가 약 ${x1(galbi.all.weight, yangji.all.weight)}배여서, 한 달 거래 금액은 둘이 거의 같았습니다.`,
  related: ['yangji', 'galbi-vs-satae', 'satae-vs-yangji', 'buwi-gyeongrakga', 'moksim-vs-apdari'],
  blocks: [
    { g4: 1, label: `갈비와 양지의 경락 평균가 (${AUC_MONTH}, 원/kg)`, a: '갈비', b: '양지', source: AU, rows: g4rows(galbi, yangji) },
    { table: 1, caption: `갈비와 양지의 경락 거래 요약 (${AUC_MONTH})`, ...sumTable('갈비', galbi.all, '양지', yangji.all), source: AU, note: NOTE },
    { h2: '값과 무게가 서로를 메운다' },
    { p: `한 달 거래 금액은 양지 ${eok(yangji.all.amount)}, 갈비 ${eok(galbi.all.amount)}으로 차이가 ${Math.abs(pct(yangji.all.amount, galbi.all.amount))}% 남짓입니다. kg당 값이 두 배 넘게 차이 나는데도 금액이 비슷한 것은 무게 때문입니다. 갈비는 ${num(galbi.all.weight)}kg, 양지는 ${num(yangji.all.weight)}kg이 거래됐고, 한 두당으로 나누면 갈비 ${kgHead(galbi.all)}kg, 양지 ${kgHead(yangji.all)}kg입니다.` },
    { p: `2등급까지 내려가 봐도 두 부위의 거리는 크게 변하지 않습니다. 2등급 양지는 ${won(auc('양지', '2').avg)}, 2등급 갈비는 ${won(auc('갈비', '2').avg)}으로 양지가 약 ${x1(auc('양지', '2').avg, auc('갈비', '2').avg)}배입니다. 1++ 등급끼리도 약 ${x1(yangji.g1pp.avg, galbi.g1pp.avg)}배였으니, 등급이 바뀌어도 두 부위의 값 비율은 거의 그대로였습니다. 등급별 비율로 따지면 1++가 1등급보다 갈비는 ${gap(galbi)}%만 높아, 갈비는 등급을 덜 타는 부위였습니다.` },
    { p: `경락 두수는 양지 ${num(yangji.all.heads)}두, 갈비 ${num(galbi.all.heads)}두로 둘 다 이 달 경락 자료에서 거래가 많은 편이었습니다. 두 부위 모두 거래 규모가 커서 한 달 숫자도 비교적 안정적으로 읽을 수 있습니다.` },
    { verdict: `${AUC_MONTH} 경락가로 양지는 갈비보다 kg당 약 ${x1(yangji.all.avg, galbi.all.avg)}배 비쌌고, 갈비는 무게로 그 차이를 메워 거래 금액이 비슷했습니다.` },
  ],
  voice: `지월리 메밀향의 대표 메뉴는 들기름 막국수와 황태비빔 막국수입니다. 경기도 광주시 초월읍 매장에서 메밀면을 직접 만들어 내고, 비빔·참기름 막국수와 한우 사골 물막국수도 함께 팝니다. 고기 부위 값과는 다른 이야기라 궁금하시면 [[@jiwolli|지월리 메밀향 소개]]를 보세요.`,
  voiceBrand: 'jiwolli',
},
{
  id: 'cmp-satae-sagol', type: 'cmp', slug: 'satae-vs-sagol', rel: 'direct', sources: [AU, OW],
  title: '사태와 사골, 고기와 뼈는 kg당 값이 몇 배나 차이 날까요?',
  answer: `${AUC_MONTH} 경락 평균가는 사태 kg당 ${won(satae.all.avg)}, 사골 ${won(sagol.all.avg)}으로 사태가 약 ${Math.round(satae.all.avg / sagol.all.avg)}배였습니다. 거래 두수는 거의 같았지만 거래 금액은 사태가 약 ${x1(satae.all.amount, sagol.all.amount)}배였습니다.`,
  related: ['sagol', 'satae-vs-yangji', 'yangji-vs-sagol', 'grade-gap', 'amso-geose-gogi'],
  blocks: [
    { g4: 1, label: `사태와 사골의 경락 평균가 (${AUC_MONTH}, 원/kg)`, a: '사태', b: '사골', source: AU, rows: g4rows(satae, sagol) },
    { table: 1, caption: `사태와 사골의 경락 거래 요약 (${AUC_MONTH})`, ...sumTable('사태', satae.all, '사골', sagol.all), source: AU, note: NOTE },
    { h2: '자릿수가 다른 두 값' },
    { p: `사태는 kg당 2만 원대, 사골은 1천 원대에서 거래됐습니다. 자릿수가 하나 다른 셈입니다. 두수는 사태 ${num(satae.all.heads)}두, 사골 ${num(sagol.all.heads)}두로 비슷했고, 거래 무게는 사골 ${num(sagol.all.weight)}kg, 사태 ${num(satae.all.weight)}kg으로 사골이 더 많았습니다. 한 두당으로는 사골 ${kgHead(sagol.all)}kg, 사태 ${kgHead(satae.all)}kg입니다.` },
    { p: `등급별 차이는 두 부위가 비슷했습니다. 1++가 1등급보다 사태는 ${gap(satae)}%, 사골은 ${gap(sagol)}% 높았습니다. 금액으로 바꾸면 이야기가 달라집니다. 사태는 등급에 따라 kg당 ${won(satae.g1pp.avg - satae.g1.avg)}이 벌어지고, 사골은 ${won(sagol.g1pp.avg - sagol.g1.avg)} 차이에 그칩니다.` },
    { p: `값의 폭도 다릅니다. 사태는 최저 ${won(satae.all.min)}, 최고 ${won(satae.all.max)}로 평균 근처에 모여 있었지만, 사골은 ${won(sagol.all.min)}에서 ${won(sagol.all.max)}까지 열 배가 넘게 벌어졌습니다. 뼈는 거래마다 값이 크게 다를 수 있다는 점이 숫자로 보입니다.` },
    { verdict: `${AUC_MONTH} 경락가로 사태는 사골의 약 ${Math.round(satae.all.avg / sagol.all.avg)}배였습니다. 등급에 따른 비율 차이는 비슷했지만, 금액으로는 사태 쪽이 훨씬 크게 움직였습니다.` },
  ],
  voice: `청효 한우곰탕의 국물은 무쇠 가마솥에서 한 번에 7시간씩, 모두 세 번 끓여 얻습니다. 원재료에서 가장 큰 몫인 사골이 40%이고, 네 가지 재료 모두 1++ 한우입니다. 사태처럼 kg당 값이 높은 고기 부위와 달리 뼈는 오래 끓이는 시간이 몫을 합니다. 끓이는 과정은 [[@cheonghyo|청효 한우곰탕 소개]]에 있습니다.`,
},
{
  id: 'cmp-kkori-galbi', type: 'cmp', slug: 'kkori-vs-galbi', rel: 'direct', sources: [AU, OW],
  title: '꼬리와 갈비, 꼬리곰탕과 갈비탕 재료는 값이 얼마나 다를까요?',
  answer: `${AUC_MONTH} 경락 평균가는 갈비 kg당 ${won(galbi.all.avg)}, 꼬리 ${won(kkori.all.avg)}으로 갈비가 약 ${x1(galbi.all.avg, kkori.all.avg)}배였습니다. 등급에 따른 값 차이는 꼬리가 ${gap(kkori)}%로 갈비 ${gap(galbi)}%보다 컸습니다.`,
  related: ['kkori', 'kkorigomtang', 'galbi-vs-satae', 'kkori-vs-sagol'],
  blocks: [
    { g4: 1, label: `꼬리와 갈비의 경락 평균가 (${AUC_MONTH}, 원/kg)`, a: '꼬리', b: '갈비', source: AU, rows: g4rows(kkori, galbi) },
    { table: 1, caption: `꼬리와 갈비의 경락 거래 요약 (${AUC_MONTH})`, ...sumTable('꼬리', kkori.all, '갈비', galbi.all), source: AU, note: NOTE },
    { h2: '거래 규모는 갈비가 압도적' },
    { p: `갈비는 이 달 ${num(galbi.all.heads)}두, ${num(galbi.all.weight)}kg이 거래됐고 꼬리는 ${num(kkori.all.heads)}두, ${num(kkori.all.weight)}kg이었습니다. 무게로 약 ${x1(galbi.all.weight, kkori.all.weight)}배, 금액으로는 갈비 ${eok(galbi.all.amount)}, 꼬리 ${eok(kkori.all.amount)}으로 약 ${Math.round(galbi.all.amount / kkori.all.amount)}배 차이입니다. 한 두당 거래 무게도 갈비 ${kgHead(galbi.all)}kg, 꼬리 ${kgHead(kkori.all)}kg으로 갈비가 많았습니다.` },
    { p: `흥미로운 것은 등급입니다. kg당 값이 훨씬 높은 갈비는 1++와 1등급 차이가 ${gap(galbi)}%에 그쳤고, 꼬리는 ${gap(kkori)}%였습니다. 금액으로는 갈비 ${won(galbi.g1pp.avg - galbi.g1.avg)}, 꼬리 ${won(kkori.g1pp.avg - kkori.g1.avg)}으로 갈비가 여전히 크지만, 비율로는 꼬리가 등급을 더 탔습니다.` },
    { p: `이 쪽은 재료 값만 견줍니다. 꼬리곰탕과 갈비탕 한 그릇에 각각 얼마만큼의 재료가 들어가는지는 음식마다 달라서, 경락가만으로 두 음식의 값을 설명할 수는 없습니다. 꼬리곰탕의 영양 일반 자료는 [[kkorigomtang|꼬리곰탕 쪽]]에 따로 정리했습니다.` },
    { verdict: `${AUC_MONTH} 경락가로 갈비는 꼬리보다 kg당 약 ${x1(galbi.all.avg, kkori.all.avg)}배 비쌌고 거래 규모도 훨씬 컸습니다. 등급에 따른 비율 차이는 꼬리 쪽이 컸습니다.` },
  ],
  voice: `청효는 꼬리를 포함한 네 가지 뼈 모두 1++ 등급 한우만 씁니다. 1++와 1등급의 값 차이를 비율로 보면 꼬리가 갈비보다 큽니다. 그 꼬리가 원재료의 25%입니다. 조미료·추출물·분말 없이 끓인다는 원칙은 [[@story|대표 인사]]와 [[@cheonghyo|청효 한우곰탕 소개]]에 담겨 있습니다.`,
},
];
