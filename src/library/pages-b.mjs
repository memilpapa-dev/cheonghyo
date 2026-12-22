// 영양 4쪽 + 재료 1쪽. 영양 수치는 식약처·식품산업클러스터진흥원 일반 자료이며 청효·지월리 제품 수치가 아니다.
import { mfds, kfic, num } from './data.mjs';
const MF = 'mfds-food-nutrition', KF = 'kfic-nutrition', OW = 'cheonghyo-owner';
const NOTE_GEN = '식약처 일반 음식 자료이며 청효·지월리 제품 수치가 아닙니다';
const NOTE_KF = '식품 영양 일반 자료이며 청효·지월리 제품 수치가 아닙니다';
const mrow = r => [r.name, r.origin.replace(/\(.*$/, '') + (/분석/.test(r.origin) ? '·분석' : '·산출'), num(r.kcal), num(r.protein, 1), num(r.fat, 1), num(r.sodium)];
const mhead = ['음식', '측정 방식', '에너지(kcal)', '단백질(g)', '지방(g)', '나트륨(mg)'];
const g = mfds('곰탕', '100g'), g100 = mfds('곰탕', '100ml'), ug = mfds('곰탕_우거지'), sg = mfds('설렁탕', '100g')[0], sm = mfds('설렁탕', '100ml'), dg = mfds('도가니탕', '100g')[0];
const kk = kfic('꼬리곰탕'), kd = kfic('도가니탕'), kt = kfic('소 부산물, 꼬리, 생것');
const gh = g.find(r => /가정식/.test(r.origin)), go = g.find(r => /외식/.test(r.origin)); // 곰탕 100g 가정식·외식 분석값
const gAll = [...g, ...g100];
const kcalMin = Math.min(...g100.map(r => r.kcal)), kcalMax = Math.max(...g100.map(r => r.kcal)), naMin = Math.min(...g100.map(r => r.sodium)), naMax = Math.max(...g100.map(r => r.sodium));
export const pagesB = [
{
  id: 'nut-4jong', type: 'nutrition', slug: 'gomtang-4jong', rel: 'direct', sources: [MF, OW], note: NOTE_GEN,
  title: '곰탕·설렁탕·도가니탕, 100g당 열량과 나트륨은 어떻게 다를까요?',
  answer: `식약처 자료에서 가정식을 분석한 값끼리 보면 100g당 곰탕 ${gh.kcal}kcal, 설렁탕 ${sg.kcal}kcal, 도가니탕 ${dg.kcal}kcal입니다. 같은 곰탕도 외식을 분석한 값은 ${go.kcal}kcal로 가정식의 두 배가 넘습니다.`,
  related: ['gomtang-beom', 'seolleongtang', 'kkorigomtang', 'sagol'],
  blocks: [
    { p: '곰탕, 설렁탕, 도가니탕은 모두 소에서 나온 재료로 끓이는 국물 음식이라 한 그릇의 구성이 비슷해 보입니다. 하지만 식약처가 공개한 음식 영양 자료에서는 같은 이름의 음식도 가정식이냐 외식이냐에 따라 숫자가 꽤 다르게 나옵니다. 여기서는 기준량이 같은 100g 자료만 골라 나란히 놓았습니다.' },
    { table: 1, caption: '곰탕 계열 국물 음식의 100g당 영양 (식약처 음식 영양 자료)', head: mhead, rows: [...g, ...ug, sg, dg].map(mrow), source: MF, note: NOTE_GEN },
    { g5: 1, label: '100g당 나트륨 (mg)', rows: [...g, ...ug, sg, dg].sort((a, b) => b.sodium - a.sodium).map(r => [`${r.name}·${/분석/.test(r.origin) && /가정/.test(r.origin) ? '가정식' : '외식'}`, r.sodium, num(r.sodium), false]), source: MF, note: '막대는 가장 높은 값 기준' },
    { p: `나트륨을 가정식끼리 보면 곰탕 ${gh.sodium}mg, 설렁탕 ${sg.sodium}mg, 도가니탕 ${dg.sodium}mg입니다. 가장 높은 값은 외식 곰탕의 ${go.sodium}mg인데, 가정식과는 조건이 달라 음식끼리의 차이로 읽을 수는 없습니다. 또 이 값은 국물 100g에 들어 있는 양이며, 한 그릇을 먹을 때의 양은 그릇 크기와 국물을 얼마나 먹느냐에 따라 달라집니다.` },
    { p: '표의 어느 줄도 청효 한우곰탕이나 지월리 메밀향 메뉴를 직접 잰 값이 아닙니다. 같은 이름의 음식이라도 레시피와 재료의 양이 다르면 숫자가 달라지므로, 이 표는 곰탕 계열 국물이 대략 어느 범위에 있는지를 가늠하는 참고 자료로만 쓰는 것이 알맞습니다.' },
  ],
  voice: '청효 한우곰탕의 영양성분 수치는 이 사이트에 싣지 않습니다. 위 표는 식약처가 공개한 일반 음식 자료이고 청효·지월리 제품 수치가 아닙니다. 청효가 직접 확인해 알려 드릴 수 있는 것은 원재료 비율(사골 40, 꼬리 25, 도가니 20, 모둠뼈 15%)과 조미료·추출물·분말을 넣지 않는다는 점입니다. 제품 이야기는 [[@cheonghyo|청효 한우곰탕 소개]]에 있습니다.',
},
{
  id: 'nut-range', type: 'nutrition', slug: 'gomtang-beom', rel: 'direct', sources: [MF, OW], note: NOTE_GEN,
  title: '곰탕 한 그릇 영양, 왜 자료마다 값이 다를까요?',
  answer: `식약처 자료에서 곰탕의 100mL당 열량은 ${kcalMin}~${kcalMax}kcal, 나트륨은 ${naMin}~${naMax}mg으로 갈립니다. 네 값 모두 급식이나 외식의 재료량으로 계산한 것이라, 재료를 얼마나 잡았느냐에 따라 달라집니다.`,
  related: ['gomtang-4jong', 'seolleongtang', 'kkorigomtang', 'yangji-vs-sagol'],
  blocks: [
    { p: `식약처 통합식품영양성분정보에는 곰탕이 한 줄이 아니라 여러 줄로 올라 있습니다. 급식 현장(초등학교, 중·고등학교, 산업체)의 재료량으로 계산한 값과 외식 식당 곰탕을 분석한 값, 가정식 레시피를 분석한 값이 따로 있기 때문입니다. 이 중 100mL 기준 4줄만 봐도 열량은 ${kcalMin}kcal에서 ${kcalMax}kcal까지, 나트륨은 ${naMin}mg에서 ${naMax}mg까지 벌어집니다.` },
    { table: 1, caption: '곰탕의 측정 방식별 영양 (식약처 음식 영양 자료, 기준량 구분)', head: ['측정 방식', '기준량', '에너지(kcal)', '단백질(g)', '지방(g)', '나트륨(mg)'], rows: gAll.map(r => [r.origin.replace(/\(.*$/, '') + (/분석/.test(r.origin) ? '·분석' : '·산출'), r.basis, num(r.kcal), num(r.protein, 1), num(r.fat, 1), num(r.sodium)]), source: MF, note: '100g 기준과 100mL 기준은 서로 직접 비교할 수 없음' },
    { g5: 1, label: '곰탕 100mL당 열량 (kcal), 급식·외식 산출값', rows: [...g100].sort((a, b) => b.kcal - a.kcal).map(r => [r.origin.replace(/\(.*$/, ''), r.kcal, num(r.kcal), false]), source: MF },
    { p: `가장 높은 값은 산업체 급식 산출값(${kcalMax}kcal)이고 가장 낮은 값은 외식 산출값(${kcalMin}kcal)으로, 같은 이름의 곰탕에서 약 ${(kcalMax / kcalMin).toFixed(1)}배 차이가 납니다. 산출값은 레시피의 재료량을 계산해 얻은 숫자라 실제로 끓인 국물의 농도와 다를 수 있고, 분석값은 가정식과 외식이 한 줄씩뿐이라 대표성에 한계가 있습니다. 그래서 하나의 숫자로 곰탕을 말하기보다 범위로 이해하는 편이 정직합니다.` },
    { p: '기준량의 단위에도 주의가 필요합니다. 100g 기준과 100mL 기준은 국물의 밀도가 달라 같은 숫자라도 같은 양이 아닙니다. 이 쪽의 표는 두 기준을 한 표에 두되 기준량 칸으로 구분했고, 서로 크기를 견주는 일은 같은 기준량 안에서만 하는 것이 맞습니다.' },
  ],
  voice: '곰탕의 숫자가 자료마다 다르다는 것은 청효 한우곰탕의 숫자도 한 번의 측정으로 단정하기 어렵다는 뜻입니다. 청효는 무쇠 가마솥에서 7시간씩 세 번, 21시간을 끓이고 식혀서 굳은 기름을 걷어 내는 과정을 직접 합니다. 그 과정의 결과를 수치로 확인한 자료가 아직 없어서 이 사이트에는 제품의 영양성분을 싣지 않았습니다. 만드는 과정은 [[@cheonghyo|청효 한우곰탕 소개]]에서 볼 수 있습니다.',
},
{
  id: 'nut-seolleong', type: 'nutrition', slug: 'seolleongtang', rel: 'direct', sources: [MF, OW], refs: ['ref-seolleong', 'ref-gomguk'], note: NOTE_GEN,
  title: '설렁탕 영양은 곰탕과 얼마나 다를까요?',
  answer: `식약처의 설렁탕 자료는 가정식 분석값 한 줄(100g)과 급식 산출값 두 줄(100mL)뿐입니다. 100g 기준 가정식은 설렁탕이 ${sg.kcal}kcal로 곰탕 가정식 ${g[0].kcal}kcal${sg.kcal === g[0].kcal ? '과 같습니다' : '과 비슷합니다'}.`,
  related: ['gomtang-4jong', 'gomtang-beom', 'kkorigomtang', 'kkori-vs-sagol'],
  blocks: [
    { table: 1, caption: '설렁탕의 영양 (식약처 음식 영양 자료)', head: ['측정 방식', '기준량', '에너지(kcal)', '수분(g)', '탄수화물(g)', '나트륨(mg)'], rows: mfds('설렁탕').map(r => [r.origin.replace(/\(.*$/, '') + (/분석/.test(r.origin) ? '·분석' : '·산출'), r.basis, num(r.kcal), num(r.water, 1), num(r.carb, 1), num(r.sodium)]), source: MF, note: '급식·산출 두 줄의 수분은 원자료에 적힌 계산값 그대로이며, 국물 음식의 실제 수분으로 보기 어려움' },
    { p: `설렁탕 자료는 세 줄입니다. 가정식으로 끓인 국물을 분석한 값은 100g에 ${sg.kcal}kcal, 수분 ${num(sg.water, 1)}g, 나트륨 ${sg.sodium}mg입니다. 초등학교와 산업체 급식의 재료량으로 계산한 값은 100mL에 각각 ${sm[0].kcal}kcal, ${sm[1].kcal}kcal이며 나트륨은 ${sm[0].sodium}mg, ${sm[1].sodium}mg으로 서로 비슷합니다.` },
    { p: `곰탕 가정식 분석값(${g[0].kcal}kcal, 나트륨 ${g[0].sodium}mg)과 견주면 열량은 같은 수준이지만 나트륨은 설렁탕 쪽이 ${Math.round((1 - sg.sodium / g[0].sodium) * 100)}% 낮게 나옵니다. 그렇다고 설렁탕이 본래 싱겁다고 말하기는 어렵습니다. 가정에서 끓인 한 가지 레시피의 분석값이어서, 식당에서 나오는 설렁탕에 같은 기준을 그대로 대입할 수는 없기 때문입니다.` },
    { p: '재료로는 두 음식을 딱 잘라 나누기 어렵습니다. 한국민족문화대백과사전은 설렁탕을 쇠머리·쇠족·쇠고기·뼈·내장 등을 모두 넣고 오래 고아 만든 곰국이라고 풀이합니다. 같은 사전은 넓은 뜻으로는 쇠머리·사골·도가니·양지머리·내장 등을 섞거나 한 가지만 넣어 여러 시간 곤 국을 곰국(곰탕)이라 부른다고 설명합니다. 겹치는 재료가 많습니다. 이 쪽은 식약처 자료에 적힌 이름대로 곰탕과 설렁탕을 나눠 비교했습니다.' },
  ],
  voice: '청효가 만드는 제품은 한우곰탕입니다. 한 봉은 550g이며 가격은 13,000원입니다. 여러 가지 뼈를 섞어 21시간 끓이는 구성이라, 이 쪽의 설렁탕 숫자를 청효 한우곰탕에 그대로 옮겨 읽어서는 안 됩니다. 이름이 비슷한 국물 음식을 비교할 때는 자료의 기준부터 확인해야 한다는 뜻으로 이 쪽을 만들었습니다. 상세한 제품 정보는 [[@cheonghyo|청효 한우곰탕 소개]]에 있습니다.',
},
{
  id: 'nut-kkori', type: 'nutrition', slug: 'kkorigomtang', rel: 'direct', sources: [KF, OW], note: NOTE_KF,
  title: '꼬리곰탕은 꼬리 그대로보다 열량이 왜 훨씬 낮을까요?',
  answer: `100g당 꼬리 생것은 ${kt.kcal}kcal인데 꼬리곰탕은 ${kk.kcal}kcal입니다. 국물이 되면서 수분이 ${num(kt.water, 1)}g에서 ${num(kk.water, 1)}g으로 늘고 지방은 ${num(kt.fat, 1)}g에서 ${num(kk.fat, 1)}g으로 줄기 때문입니다.`,
  related: ['kkori', 'gomtang-4jong', 'gomtang-beom', 'seolleongtang'],
  blocks: [
    { table: 1, caption: '꼬리와 곰탕 계열 국물의 100g당 영양 (식품 영양정보)', head: ['식품', '에너지(kcal)', '수분(g)', '단백질(g)', '지방(g)'], rows: [kt, kk, kd, kfic('사골국, 인스턴트')].map(r => [r.name, num(r.kcal), num(r.water, 1), num(r.protein, 1), num(r.fat, 1)]), source: KF, note: NOTE_KF },
    { p: `재료와 완성된 국물의 차이는 수분에서 시작합니다. 날것의 꼬리는 수분이 ${num(kt.water, 1)}g이고 지방이 ${num(kt.fat, 1)}g이지만, 꼬리곰탕은 물을 넉넉히 넣어 끓이므로 수분이 ${num(kk.water, 1)}g으로 올라가고 지방은 ${num(kk.fat, 1)}g으로 내려갑니다. 지방이 ${num(kt.fat, 1)}g에서 ${num(kk.fat, 1)}g으로 줄어드는 것은 끓이는 동안 기름이 우러나 국물 위에 뜨는 것을 걷어 내거나 국물에 희석되기 때문으로 해석할 수 있습니다.` },
    { p: `단백질은 꼬리 생것이 ${num(kt.protein, 1)}g, 꼬리곰탕이 ${num(kk.protein, 1)}g으로 크게 줄지 않았습니다. 고기 건더기가 함께 담긴 값으로 보입니다. 그래서 국물만 마셨을 때와 건더기까지 먹었을 때의 숫자가 다르다는 점도 염두에 둘 필요가 있습니다. 도가니탕은 열량 ${kd.kcal}kcal에 지방 ${num(kd.fat, 1)}g으로 꼬리곰탕보다 낮습니다. 식약처 자료의 도가니탕 가정식 값(100g당 ${dg.kcal}kcal)과도 달라, 자료마다 차이가 있습니다.` },
    { p: `사골국 인스턴트 제품은 100g당 ${kfic('사골국, 인스턴트').kcal}kcal로 훨씬 낮은데, 인스턴트 제품의 값이라 직접 끓인 국물과 같은 잣대로 비교할 수 없습니다.` },
  ],
  voice: '청효 한우곰탕은 꼬리 하나가 주인공인 국물이 아닙니다. 꼬리 25%에 사골 40%, 도가니 20%, 모둠뼈 15%를 함께 씁니다. 위 표의 꼬리곰탕 숫자를 청효 곰탕에 옮겨 읽으면 안 되는 이유입니다. 끓인 뒤에는 식혀서 굳어진 기름을 직접 걷어 내는 과정을 거칩니다. 이 과정의 순서는 [[@cheonghyo|청효 한우곰탕 소개]]에 손질, 끓이고, 식히고, 기름 제거 네 단계로 적혀 있습니다.',
},
{
  id: 'ing-oil', type: 'ingredient', slug: 'deulgireum-chamgireum', rel: 'direct', sources: [KF, OW], refs: ['ref-oil'], note: NOTE_KF, voiceBrand: 'jiwolli',
  title: '들기름과 참기름, 막국수에서 어떤 역할을 하고 열량은 어떻게 다를까요?',
  answer: `두 기름은 열량이 거의 같습니다. 100g당 들기름 ${kfic('들기름').kcal}kcal, 참기름 ${kfic('참기름').kcal}kcal이고 둘 다 지방이 99.5g을 넘습니다. 지방의 종류는 서로 다릅니다.`,
  related: ['makguksu-ilingbun', 'memil-gongjeong', 'makguksu-vs-naengmyeon', 'kkori-vs-sagol'],
  blocks: [
    { table: 1, caption: '들기름·참기름과 막국수 재료의 100g당 영양 (식품 영양정보)', head: ['식품', '에너지(kcal)', '수분(g)', '단백질(g)', '지방(g)'], rows: [kfic('들기름'), kfic('참기름'), kfic('메밀 국수, 생것, 삶은것'), kfic('막국수')].map(r => [r.name, num(r.kcal), num(r.water, 1), num(r.protein, 1), num(r.fat, 1)]), source: KF, note: NOTE_KF },
    { p: `두 기름은 열량과 지방의 양이 거의 같습니다. 들기름은 지방 ${num(kfic('들기름').fat, 2)}g에 수분 ${num(kfic('들기름').water, 1)}g, 참기름은 지방 ${num(kfic('참기름').fat, 2)}g에 수분 ${num(kfic('참기름').water, 1)}g입니다. 다른 것은 지방의 종류입니다. 같은 자료에서 다중불포화지방산은 들기름 ${num(kfic('들기름').pufa, 1)}g, 참기름 ${num(kfic('참기름').pufa, 1)}g이고, 단일불포화지방산은 들기름 ${num(kfic('들기름').mufa, 1)}g, 참기름 ${num(kfic('참기름').mufa, 1)}g입니다.` },
    { p: '두 기름은 원료가 다릅니다. 식품공전에서 압착들기름은 들깨를, 압착참기름은 참깨를 압착해 얻은 기름입니다. 이 쪽은 어느 쪽이 낫다고 정하지 않습니다. 막국수에 두를 때는 원하는 향으로 고르시면 됩니다.' },
    { p: `같은 100g으로 보면 삶은 메밀국수는 ${kfic('메밀 국수, 생것, 삶은것').kcal}kcal, 완성된 막국수는 ${kfic('막국수').kcal}kcal로 기름보다 훨씬 낮습니다. 다만 한 그릇에 면과 기름이 몇 g씩 들어가는지는 이 자료에 없습니다. 그래서 한 그릇 열량에서 면과 기름 가운데 어느 쪽 몫이 큰지는 여기서 말하지 않습니다.` },
  ],
  voice: '지월리 메밀향의 메뉴에는 고소한 들기름 막국수와 향긋한 참기름 막국수가 있고, 두 가지 모두 11,000원입니다. 매장은 직접 뽑은 메밀면과 직접 짜낸 기름을 내세웁니다. 기름이 서로 다른 두 메뉴라서, 처음 가는 손님이 향의 차이를 확인하기에 좋은 구성입니다. 경기도 광주시 초월읍 설월길36번길 12 1층에 있고 일요일은 쉽니다. 안내는 [[@visit|지월리 메밀향 방문 안내]]에서 볼 수 있습니다.',
},
];
