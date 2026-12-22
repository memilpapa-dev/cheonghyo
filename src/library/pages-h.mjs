// 6차 공개 묶음(12-16): 암소·거세우 경락가 비교 2쪽. 숫자는 경락 자료 성별 행(data/library/auction-sex.json)에서 계산한다.
// 암소 거래는 부위마다 10여 두뿐이라 결론 대신 "이 달 기록"으로만 쓴다. "무첨가"는 새로 쓰지 않는다.
import { aucSex, num, won, AUC_MONTH } from './data.mjs';
const AU = 'ekape-hanwoo-auction-2026-10', OW = 'cheonghyo-owner';
const ratio = (a, b) => Math.round(a / b * 100); // 암소 값이 거세우의 몇 %인지
const diff = (a, b) => Math.round((a / b - 1) * 100);
const S = (part, g = '전체') => ({ part, f: aucSex(part, '암', g), m: aucSex(part, '거세', g) });
const all = S('전체');
const BONES = ['사골', '꼬리', '우족', '잡뼈'].map(p => S(p));
const MEAT = ['안심', '등심', '채끝', '특수부위', '양지', '앞다리', '우둔', '설도', '목심', '사태', '갈비'].map(p => S(p));
const s1pp = S('사골', '1++'), k1pp = S('꼬리', '1++');
const share = num(all.f.heads / (all.f.heads + all.m.heads) * 100, 1);
const bLo = BONES.reduce((a, b) => (ratio(b.f.avg, b.m.avg) < ratio(a.f.avg, a.m.avg) ? b : a));
const bHi = BONES.reduce((a, b) => (ratio(b.f.avg, b.m.avg) > ratio(a.f.avg, a.m.avg) ? b : a));
const near = MEAT.filter(x => Math.abs(diff(x.f.avg, x.m.avg)) <= 5);
const higherF = MEAT.filter(x => x.f.avg > x.m.avg);
const lowest = MEAT.reduce((a, b) => (diff(b.f.avg, b.m.avg) < diff(a.f.avg, a.m.avg) ? b : a));
const NOTE_MEAT = `암소는 고기 부위마다 경락 두수가 ${Math.min(...MEAT.map(x => x.f.heads))}~${Math.max(...MEAT.map(x => x.f.heads))}두뿐이라 한 달 기록으로만 보세요`;
const NOTE_SMALL = `암소는 뼈 부위마다 경락 두수가 ${Math.min(...BONES.map(x => x.f.heads))}~${Math.max(...BONES.map(x => x.f.heads))}두뿐이라 한 달 기록으로만 보세요`;

export const pagesH = [
{
  id: 'cmp-sex-bones', type: 'cmp', slug: 'amso-geose-ppyeo', rel: 'direct', sources: [AU, OW],
  title: '암소 뼈와 거세우 뼈, 경락가는 얼마나 차이 날까요?',
  answer: `${AUC_MONTH} 한우 경락에서 암소 뼈는 거세우 뼈보다 kg당 값이 낮았습니다. 거세우 값을 100으로 보면 암소는 ${bHi.part} ${ratio(bHi.f.avg, bHi.m.avg)}, ${bLo.part} ${ratio(bLo.f.avg, bLo.m.avg)} 수준이었습니다.`,
  related: ['sagol', 'kkori', 'jappyeo-vs-sagol', 'amso-geose-gogi'],
  blocks: [
    { g4: 1, label: `암소와 거세우, 국물 뼈의 경락 평균가 (${AUC_MONTH}, 원/kg)`, a: '암소', b: '거세우', source: AU, rows: BONES.map(x => [x.part, x.f.avg, x.m.avg, num(x.f.avg), num(x.m.avg)]) },
    { table: 1, caption: `국물 뼈 네 가지의 성별 경락 요약 (${AUC_MONTH})`, head: ['부위', '암소 평균(원/kg)', '거세우 평균(원/kg)', '암소 ÷ 거세우', '암소 두수', '거세우 두수'], rows: BONES.map(x => [x.part, num(x.f.avg), num(x.m.avg), `${ratio(x.f.avg, x.m.avg)}%`, `${num(x.f.heads)}두`, `${num(x.m.heads)}두`]), source: AU, note: NOTE_SMALL },
    { h2: '네 가지 뼈 모두 암소 쪽이 낮았다' },
    { p: `경락 두수를 부위마다 모두 더하면 암소는 ${num(all.f.heads)}두로 전체 ${num(all.f.heads + all.m.heads)}두의 ${share}%였습니다. 여러 부위를 더한 수라 소의 마릿수와는 다릅니다. 거래의 대부분이 거세우라서, 부위별 평균가도 거세우 값에 거의 맞춰져 있습니다. 성별로 나누어 보면 국물에 쓰는 뼈 네 가지는 모두 암소 쪽 값이 낮았습니다. 사골은 암소 ${won(BONES[0].f.avg)}, 거세우 ${won(BONES[0].m.avg)}이고, 꼬리는 ${won(BONES[1].f.avg)}과 ${won(BONES[1].m.avg)}입니다.` },
    { p: `같은 1++ 등급끼리 견줘도 방향은 같았습니다. 1++ 사골은 암소 ${won(s1pp.f.avg)}, 거세우 ${won(s1pp.m.avg)}이고, 1++ 꼬리는 ${won(k1pp.f.avg)}, ${won(k1pp.m.avg)}입니다. 등급이 같아도 성별에 따라 뼈 값이 갈렸다는 뜻입니다. 다만 1++ 암소 사골은 ${num(s1pp.f.heads)}두, 꼬리는 ${num(k1pp.f.heads)}두의 거래라서 값의 이유까지 이 자료로 말하기는 어렵습니다.` },
    { p: `한 두당 거래 무게도 달랐습니다. 사골은 암소 ${num(BONES[0].f.weight / BONES[0].f.heads, 1)}kg, 거세우 ${num(BONES[0].m.weight / BONES[0].m.heads, 1)}kg이었습니다. 경락 자료는 거래 기록만 담고 있어서, 이 차이가 소의 크기 때문인지 다른 까닭인지는 나와 있지 않습니다.` },
    { verdict: `${AUC_MONTH} 경락가로 국물 뼈 네 가지는 모두 암소가 거세우보다 쌌습니다. 암소 거래가 적어 한 달 숫자로 굳혀 말하기는 이르니, 다음 달 자료와 함께 보는 편이 좋습니다.` },
  ],
  voice: `성별 값은 이 자료에서 처음 나누어 본 숫자입니다. 청효가 쓰는 뼈를 고를 때 암소와 거세우를 가르는지는 대표에게 확인한 기록이 없어서, 여기서 청효와 이어 말하지 않습니다. 청효에 대해 확인된 이야기는 [[@cheonghyo|청효 한우곰탕 소개]]와 [[@story|대표 인사]]에 있습니다.`,
},
{
  id: 'cmp-sex-meat', type: 'cmp', slug: 'amso-geose-gogi', rel: 'direct', sources: [AU, OW],
  title: '암소 고기와 거세우 고기, 부위별 경락가는 얼마나 다를까요?',
  answer: `${AUC_MONTH} 한우 경락에서 고기 부위 ${MEAT.length}가지 가운데 ${near.length}가지는 암소와 거세우의 평균가 차이가 5% 안쪽이었습니다. 가장 크게 벌어진 ${lowest.part}는 암소가 ${Math.abs(diff(lowest.f.avg, lowest.m.avg))}% 낮았습니다.`,
  related: ['amso-geose-ppyeo', 'buwi-gyeongrakga', 'ansim-vs-deungsim', 'galbi-vs-satae'],
  blocks: [
    { g4: 1, label: `암소와 거세우, 고기 부위 경락 평균가 (${AUC_MONTH}, 원/kg)`, a: '암소', b: '거세우', source: AU, rows: MEAT.slice(0, 6).map(x => [x.part, x.f.avg, x.m.avg, num(x.f.avg), num(x.m.avg)]) },
    { table: 1, caption: `고기 부위의 성별 경락 평균가 (${AUC_MONTH})`, head: ['부위', '암소(원/kg)', '거세우(원/kg)', '암소가 높거나 낮은 정도', '암소 두수'], rows: MEAT.map(x => [x.part, num(x.f.avg), num(x.m.avg), `${diff(x.f.avg, x.m.avg) > 0 ? '+' : ''}${diff(x.f.avg, x.m.avg)}%`, `${num(x.f.heads)}두`]), source: AU, note: NOTE_MEAT },
    { h2: '뼈와 달리 고기는 거의 붙어 있다' },
    { p: `국물 뼈에서는 암소 값이 거세우의 ${Math.min(...BONES.map(x => ratio(x.f.avg, x.m.avg)))}~${Math.max(...BONES.map(x => ratio(x.f.avg, x.m.avg)))}% 수준이었지만, 고기 부위는 사정이 달랐습니다. 표의 ${MEAT.length}가지 가운데 ${near.map(x => x.part).join('·')}는 두 성별의 차이가 5% 안쪽이었습니다. ${higherF.length ? `${higherF.map(x => x.part).join('·')}는 오히려 암소 쪽 평균이 조금 높았습니다.` : ''}` },
    { p: `차이가 컸던 곳은 ${MEAT.filter(x => Math.abs(diff(x.f.avg, x.m.avg)) > 5).map(x => `${x.part}(${diff(x.f.avg, x.m.avg)}%)`).join(', ')}입니다. ${lowest.part}는 암소 ${won(lowest.f.avg)}, 거세우 ${won(lowest.m.avg)}으로, 비율로는 가장 많이 벌어졌습니다. 암소는 이 달 거래가 부위마다 ${Math.min(...MEAT.map(x => x.f.heads))}~${Math.max(...MEAT.map(x => x.f.heads))}두뿐이어서, 한두 건의 거래가 평균을 크게 움직일 수 있습니다.` },
    { p: '이 표는 등급을 모두 합친 평균입니다. 암소와 거세우는 등급 구성이 다를 수 있어서, 같은 등급끼리 비교한 값과는 달라질 수 있습니다.' },
    { verdict: `${AUC_MONTH} 경락가로 고기 부위 대부분은 암소와 거세우의 값이 5% 안쪽으로 가까웠습니다. 성별에 따른 값 차이는 고기보다 뼈 부위에서 훨씬 뚜렷했습니다.` },
  ],
  voice: `거래가 적은 자료는 결론을 내리기보다 다음 달 숫자와 함께 다시 봐야 한다는 것이 이 자료실이 숫자를 다루는 방식입니다. 청효 한우곰탕의 재료 등급에 관한 이야기는 [[grade-gap|1++와 1등급 비교]]에, 제품 소개는 [[@cheonghyo|청효 한우곰탕 소개]]에 있습니다.`,
},
];
