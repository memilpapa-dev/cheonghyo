// 5차 공개 묶음(12-15): 구이·정육 부위 비교 5쪽. 숫자는 경락 자료(data.mjs)에서 계산한다.
// 부위의 위치·쓰임·맛 설명은 근거 자료가 없어 쓰지 않는다. "무첨가"는 새로 쓰지 않는다(총괄 기준 12-13).
import { auc, won, num, AUC_MONTH } from './data.mjs';
const AU = 'ekape-hanwoo-auction-2026-10', OW = 'cheonghyo-owner';
const pct = (a, b) => Math.round((a / b - 1) * 100);
const x1 = (a, b) => (a / b).toFixed(1);
const x2 = (a, b) => (a / b).toFixed(2);
const perHead = p => p.weight / p.heads;
const kgHead = p => num(perHead(p), 1);
const eok = n => n >= 1e8 ? `${(n / 1e8).toFixed(1)}억 원` : `${num(Math.round(n / 1e4))}만 원`;
const P = n => ({ all: auc(n), g1pp: auc(n, '1++'), g1: auc(n, '1'), g2: auc(n, '2') });
const ansim = P('안심'), deung = P('등심'), chae = P('채끝'), udun = P('우둔'), seoldo = P('설도'), mok = P('목심'), apd = P('앞다리'), teuk = P('특수부위');
const sumTable = (na, a, nb, b) => ({ head: ['항목', na, nb], rows: [['평균가(원/kg)', num(a.avg), num(b.avg)], ['경락 두수', `${num(a.heads)}두`, `${num(b.heads)}두`], ['거래 중량(kg)', num(a.weight), num(b.weight)], ['거래 금액', eok(a.amount), eok(b.amount)], ['한 두당 거래 중량(kg)', kgHead(a), kgHead(b)], ['최고(원/kg)', num(a.max), num(b.max)], ['최저(원/kg)', num(a.min), num(b.min)]] });
const g4rows = (a, b) => [['1++ 등급', a.g1pp.avg, b.g1pp.avg, num(a.g1pp.avg), num(b.g1pp.avg)], ['1등급', a.g1.avg, b.g1.avg, num(a.g1.avg), num(b.g1.avg)], ['2등급', a.g2.avg, b.g2.avg, num(a.g2.avg), num(b.g2.avg)]];
const NOTE = '한 두당 거래 중량 = 거래 중량 ÷ 경락 두수(계산값). 거래 금액은 자료의 경락 금액 합계';
const gap = p => pct(p.g1pp.avg, p.g1.avg);
const PACK = { g: 550, won: 13000 }; // 대표 확인 12-13

export const pagesG = [
{
  id: 'cmp-ansim-deungsim', type: 'cmp', slug: 'ansim-vs-deungsim', rel: 'direct', sources: [AU, OW],
  title: '안심과 등심, 등급이 낮아지면 값 차이가 얼마나 벌어질까요?',
  answer: `${AUC_MONTH} 경락 평균가는 안심 kg당 ${won(ansim.all.avg)}, 등심 ${won(deung.all.avg)}으로 안심이 약 ${pct(ansim.all.avg, deung.all.avg)}% 높았습니다. 1++ 등급에서는 ${x2(ansim.g1pp.avg, deung.g1pp.avg)}배였던 차이가 2등급에서는 ${x2(ansim.g2.avg, deung.g2.avg)}배로 커졌습니다.`,
  related: ['grade-gap', 'buwi-gyeongrakga', 'deungsim-vs-chaekkeut', 'teuksubuwi-vs-ansim'],
  blocks: [
    { g4: 1, label: `안심과 등심의 등급별 경락 평균가 (${AUC_MONTH}, 원/kg)`, a: '안심', b: '등심', source: AU, rows: g4rows(ansim, deung) },
    { table: 1, caption: `안심과 등심의 경락 거래 요약 (${AUC_MONTH})`, ...sumTable('안심', ansim.all, '등심', deung.all), source: AU, note: NOTE },
    { h2: '등심은 등급을 더 탄다' },
    { p: `1++ 등급이 1등급보다 안심은 ${gap(ansim)}%, 등심은 ${gap(deung)}% 높았습니다. 등심 쪽이 등급에 따라 값이 더 크게 움직인 것입니다. 그래서 등급을 내려갈수록 두 부위의 거리가 벌어집니다. 1++ 등급 안심과 등심의 차이는 kg당 ${won(ansim.g1pp.avg - deung.g1pp.avg)}이지만, 2등급에서는 ${won(ansim.g2.avg - deung.g2.avg)}입니다.` },
    { p: `중간 등급인 1+도 같은 흐름입니다. 1+ 안심은 ${won(auc('안심', '1+').avg)}, 1+ 등심은 ${won(auc('등심', '1+').avg)}으로 약 ${x2(auc('안심', '1+').avg, auc('등심', '1+').avg)}배였습니다. 1++에서 1+, 1, 2등급으로 내려갈 때마다 비율이 커지니, 경락가에서는 등급이 낮을수록 안심과 등심의 비율 차이가 컸습니다. 거래 규모는 등심이 더 커서, 한 두당 거래 무게가 안심의 약 ${x1(perHead(deung.all), perHead(ansim.all))}배였습니다.` },
    { p: '이 숫자는 도매 경매값이라 정육점 가격과는 다르고, 한 달치 기록이라 다음 달 순서는 바뀔 수 있습니다.' },
    { verdict: `${AUC_MONTH} 경락가로 안심은 등심보다 비쌌고, 그 차이는 등급이 낮을수록 커졌습니다. 1++ 등급끼리라면 두 부위의 값은 비교적 가깝습니다.` },
  ],
  voice: `청효 한우곰탕 국물에 쓰는 뼈는 모두 1++ 등급 한우입니다. 이 쪽에서 본 것처럼 같은 1++ 안에서도 부위마다 값의 크기는 크게 다르지만, 국물에 들어가는 것은 안심이나 등심이 아니라 사골·꼬리·도가니·모둠뼈 네 가지 뼈입니다. 뼈 부위의 등급별 값은 [[grade-gap|1++와 1등급 비교]]에 따로 있습니다.`,
},
{
  id: 'cmp-deungsim-chaekkeut', type: 'cmp', slug: 'deungsim-vs-chaekkeut', rel: 'direct', sources: [AU, OW],
  title: '등심과 채끝, 경락가는 얼마나 차이 날까요?',
  answer: `${AUC_MONTH} 경락 평균가는 채끝 kg당 ${won(chae.all.avg)}, 등심 ${won(deung.all.avg)}으로 채끝이 약 ${pct(chae.all.avg, deung.all.avg)}% 높았습니다. 1++와 1등급의 차이는 채끝 ${gap(chae)}%, 등심 ${gap(deung)}%로 거의 같았습니다.`,
  related: ['ansim-vs-deungsim', 'buwi-gyeongrakga', 'grade-gap', 'teuksubuwi-vs-ansim'],
  blocks: [
    { g4: 1, label: `채끝과 등심의 등급별 경락 평균가 (${AUC_MONTH}, 원/kg)`, a: '채끝', b: '등심', source: AU, rows: g4rows(chae, deung) },
    { table: 1, caption: `채끝과 등심의 경락 거래 요약 (${AUC_MONTH})`, ...sumTable('채끝', chae.all, '등심', deung.all), source: AU, note: NOTE },
    { h2: '등급 반응은 닮았고 규모는 다르다' },
    { p: `두 부위는 등급에 따라 값이 움직이는 정도가 비슷했습니다. 1++에서 1등급으로 내려가면 채끝은 ${won(chae.g1pp.avg - chae.g1.avg)}, 등심은 ${won(deung.g1pp.avg - deung.g1.avg)} 낮아집니다. 2등급에서는 채끝 ${won(chae.g2.avg)}, 등심 ${won(deung.g2.avg)}으로 차이가 ${won(chae.g2.avg - deung.g2.avg)}까지 좁혀졌습니다.` },
    { p: `거래 규모는 등심이 컸습니다. 경락 두수는 등심 ${num(deung.all.heads)}두, 채끝 ${num(chae.all.heads)}두이고, 한 두당 거래 무게는 등심 ${kgHead(deung.all)}kg, 채끝 ${kgHead(chae.all)}kg으로 약 ${x1(perHead(deung.all), perHead(chae.all))}배입니다. 금액으로는 등심이 ${eok(deung.all.amount)}, 채끝이 ${eok(chae.all.amount)}이었습니다.` },
    { p: `최고가는 채끝 ${won(chae.all.max)}, 등심 ${won(deung.all.max)}으로 거의 같은 높이였고, 최저가는 채끝 ${won(chae.all.min)}, 등심 ${won(deung.all.min)}이었습니다. 맨 위와 맨 아래 거래값은 두 부위가 비슷한 높이에 있었습니다.` },
    { verdict: `${AUC_MONTH} 경락가로 채끝은 등심보다 kg당 약 ${pct(chae.all.avg, deung.all.avg)}% 비쌌고, 등급에 따른 값의 움직임은 두 부위가 비슷했습니다.` },
  ],
  voice: `경락가는 kg당 값이라 완성된 음식의 값과 바로 견줄 수 없습니다. 예를 들어 청효 한우곰탕은 한 봉 ${num(PACK.g)}g에 ${num(PACK.won)}원으로, kg으로 바꾸면 약 ${won(PACK.won / PACK.g * 1000)}입니다. 하지만 이 값은 오래 끓인 국물로 만든 곰탕의 값이어서 날고기 경매값과 같은 줄에 놓을 수 없습니다. 제품 이야기는 [[@cheonghyo|청효 한우곰탕 소개]]에 있습니다.`,
},
{
  id: 'cmp-udun-seoldo', type: 'cmp', slug: 'udun-vs-seoldo', rel: 'direct', sources: [AU, OW],
  title: '우둔과 설도, 등급이 값을 얼마나 가를까요?',
  answer: `${AUC_MONTH} 경락 평균가는 우둔 kg당 ${won(udun.all.avg)}, 설도 ${won(seoldo.all.avg)}으로 우둔이 약 ${pct(udun.all.avg, seoldo.all.avg)}% 높았습니다. 1++와 1등급의 차이는 우둔이 ${gap(udun)}%뿐이고 설도는 ${gap(seoldo)}%였습니다.`,
  related: ['buwi-gyeongrakga', 'grade-gap', 'moksim-vs-apdari', 'sobija-gagyeok-heureum'],
  blocks: [
    { g4: 1, label: `우둔과 설도의 등급별 경락 평균가 (${AUC_MONTH}, 원/kg)`, a: '우둔', b: '설도', source: AU, rows: g4rows(udun, seoldo) },
    { table: 1, caption: `우둔과 설도의 경락 거래 요약 (${AUC_MONTH})`, ...sumTable('우둔', udun.all, '설도', seoldo.all), source: AU, note: NOTE },
    { h2: '1++·1+·1등급 값이 거의 같았던 우둔' },
    { p: `우둔은 1++ 등급 ${won(udun.g1pp.avg)}, 1등급 ${won(udun.g1.avg)}으로 값이 거의 같았습니다. 1+ 등급도 ${won(auc('우둔', '1+').avg)}이어서 세 등급이 kg당 1,000원 안쪽에 모였습니다. 설도는 1++ ${won(seoldo.g1pp.avg)}, 1등급 ${won(seoldo.g1.avg)}으로 차이가 ${won(seoldo.g1pp.avg - seoldo.g1.avg)}이었습니다. 다만 우둔의 2등급은 ${won(udun.g2.avg)}으로 더 낮았습니다.` },
    { p: `거래 규모는 설도가 컸습니다. 경락 두수는 설도 ${num(seoldo.all.heads)}두, 우둔 ${num(udun.all.heads)}두로 약 ${x1(seoldo.all.heads, udun.all.heads)}배이고, 거래 무게도 설도 ${num(seoldo.all.weight)}kg, 우둔 ${num(udun.all.weight)}kg입니다. 한 두당 거래 무게는 우둔 ${kgHead(udun.all)}kg, 설도 ${kgHead(seoldo.all)}kg이었습니다.` },
    { p: `값의 폭은 둘 다 좁았습니다. 우둔은 kg당 ${won(udun.all.min)}~${won(udun.all.max)}, 설도는 ${won(seoldo.all.min)}~${won(seoldo.all.max)}에서 거래됐습니다. 평균 한 줄로도 실제 거래값을 비교적 잘 짐작할 수 있는 부위들입니다.` },
    { verdict: `${AUC_MONTH} 경락가로 우둔이 설도보다 약 ${pct(udun.all.avg, seoldo.all.avg)}% 비쌌고, 우둔은 1++·1+·1등급의 값이 거의 같았습니다.` },
  ],
  voice: `청효 한우곰탕은 한 번 끓이고 끝내지 않습니다. 무쇠 가마솥에서 7시간 끓이는 일을 세 번 되풀이해 모두 21시간을 씁니다. 이 쪽의 우둔과 설도는 청효의 원재료가 아니어서 곰탕 이야기와는 따로 읽어 주세요. 끓이는 과정은 [[@cheonghyo|청효 한우곰탕 소개]]에 있습니다.`,
},
{
  id: 'cmp-moksim-apdari', type: 'cmp', slug: 'moksim-vs-apdari', rel: 'direct', sources: [AU, OW],
  title: '목심과 앞다리, 경락가와 거래 무게는 어떻게 다를까요?',
  answer: `${AUC_MONTH} 경락 평균가는 앞다리 kg당 ${won(apd.all.avg)}, 목심 ${won(mok.all.avg)}으로 앞다리가 약 ${x1(apd.all.avg, mok.all.avg)}배였습니다. 한 두당 거래 무게도 앞다리가 ${kgHead(apd.all)}kg으로 목심 ${kgHead(mok.all)}kg보다 많았습니다.`,
  related: ['buwi-gyeongrakga', 'udun-vs-seoldo', 'grade-gap', 'galbi-vs-satae'],
  blocks: [
    { g4: 1, label: `앞다리와 목심의 등급별 경락 평균가 (${AUC_MONTH}, 원/kg)`, a: '앞다리', b: '목심', source: AU, rows: g4rows(apd, mok) },
    { table: 1, caption: `앞다리와 목심의 경락 거래 요약 (${AUC_MONTH})`, ...sumTable('앞다리', apd.all, '목심', mok.all), source: AU, note: NOTE },
    { h2: '두수는 같고 금액은 두 배 넘게' },
    { p: `경락 두수는 앞다리 ${num(apd.all.heads)}두, 목심 ${num(mok.all.heads)}두로 비슷했습니다. 그런데 거래 무게는 앞다리 ${num(apd.all.weight)}kg, 목심 ${num(mok.all.weight)}kg으로 약 ${x1(apd.all.weight, mok.all.weight)}배였고, kg당 값도 앞다리가 높아 거래 금액은 앞다리 ${eok(apd.all.amount)}, 목심 ${eok(mok.all.amount)}으로 약 ${x1(apd.all.amount, mok.all.amount)}배 차이가 났습니다.` },
    { p: `등급별로는 앞다리 1++가 1등급보다 ${gap(apd)}%, 목심은 ${gap(mok)}% 높았습니다. 최고가를 보면 앞다리는 kg당 ${won(apd.all.max)}까지 거래됐고 목심은 ${won(mok.all.max)}이 가장 높았습니다. 목심에서 가장 비싸게 거래된 값도 앞다리의 평균보다 낮았습니다.` },
    { p: '경락 자료는 부위의 이름과 등급, 거래 기록만 담고 있습니다. 두 부위를 어떤 요리에 쓰는지는 이 자료에 없어서 이 쪽에서 다루지 않았습니다.' },
    { verdict: `${AUC_MONTH} 경락가로 앞다리는 목심보다 kg당 약 ${x1(apd.all.avg, mok.all.avg)}배 비쌌고, 한 두당 거래 무게와 금액 모두 앞다리가 컸습니다.` },
  ],
  voice: `청효 한우곰탕 국물에 쓰는 뼈 가운데 도가니가 20%를 차지합니다. 도가니는 이번 경락 자료에 따로 나오지 않아서 값을 싣지 못했지만, 사골 40%와 꼬리 25%, 모둠뼈 15%와 함께 1++ 한우에서 나온 뼈 재료입니다. 비율을 그림으로 보려면 [[sagol|사골 쪽]]을 열어 보세요.`,
},
{
  id: 'cmp-teuksu-ansim', type: 'cmp', slug: 'teuksubuwi-vs-ansim', rel: 'direct', sources: [AU, OW],
  title: '특수부위와 안심, kg당 값이 거의 같은데 무엇이 다를까요?',
  answer: `${AUC_MONTH} 경락 평균가는 특수부위 kg당 ${won(teuk.all.avg)}, 안심 ${won(ansim.all.avg)}으로 차이가 ${won(Math.abs(teuk.all.avg - ansim.all.avg))}에 그쳤습니다. 대신 한 두당 거래 무게는 안심이 약 ${x1(perHead(ansim.all), perHead(teuk.all))}배였습니다.`,
  related: ['ansim-vs-deungsim', 'buwi-gyeongrakga', 'deungsim-vs-chaekkeut', 'grade-gap'],
  blocks: [
    { g4: 1, label: `특수부위와 안심의 등급별 경락 평균가 (${AUC_MONTH}, 원/kg)`, a: '특수부위', b: '안심', source: AU, rows: g4rows(teuk, ansim) },
    { table: 1, caption: `특수부위와 안심의 경락 거래 요약 (${AUC_MONTH})`, ...sumTable('특수부위', teuk.all, '안심', ansim.all), source: AU, note: NOTE },
    { h2: '가장 비싼 두 줄' },
    { p: `이 달 경락 자료에서 kg당 평균이 10만 원을 넘은 부위는 특수부위(${won(teuk.all.avg)}), 안심(${won(ansim.all.avg)}), 채끝(${won(chae.all.avg)}) 세 가지였고, 특수부위와 안심이 가장 위에 나란히 있었습니다. 경락 두수도 특수부위 ${num(teuk.all.heads)}두, 안심 ${num(ansim.all.heads)}두로 비슷했습니다.` },
    { p: `다른 점은 무게입니다. 한 두당 거래 무게는 특수부위 ${kgHead(teuk.all)}kg, 안심 ${kgHead(ansim.all)}kg이고, 그래서 거래 금액은 안심 ${eok(ansim.all.amount)}, 특수부위 ${eok(teuk.all.amount)}으로 안심이 컸습니다. 등급에 따른 차이는 특수부위가 ${gap(teuk)}%, 안심이 ${gap(ansim)}%로 특수부위 쪽이 조금 컸습니다.` },
    { p: '경락 자료의 "특수부위"는 하나의 이름으로 묶인 줄이고, 그 안에 어떤 부위가 들어 있는지는 자료에 나와 있지 않습니다. 그래서 이 쪽에서는 특수부위의 구성을 짐작해 적지 않았습니다.' },
    { verdict: `${AUC_MONTH} 경락가로 특수부위와 안심은 kg당 값이 거의 같았습니다. 거래 무게와 금액은 안심이, 등급에 따른 값 차이는 특수부위가 조금 더 컸습니다.` },
  ],
  voice: `이 자료실은 공공 자료에 적힌 숫자와 대표가 확인한 사실만 씁니다. 자료에 없는 것은 비슷한 이름으로 짐작해 채우지 않는다는 원칙은 청효 한우곰탕의 원재료를 소개할 때도 같습니다. 국물에 쓰는 뼈 네 가지와 비율은 [[@cheonghyo|청효 한우곰탕 소개]]에, 대표가 이 일을 시작한 이야기는 [[@story|대표 인사]]에 있습니다.`,
},
];
