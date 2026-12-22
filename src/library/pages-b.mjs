// 영양 4쪽 + 재료 1쪽. 영양 수치는 식약처·식품산업클러스터진흥원 일반 자료이며 청효·지월리 제품 수치가 아니다.
import { mfds, kfic, serving, bowl, num } from './data.mjs';
const MF = 'mfds-food-nutrition', KF = 'kfic-nutrition', OW = 'cheonghyo-owner';
const NOTE_GEN = '식약처 일반 음식 자료이며 청효·지월리 제품 수치가 아닙니다';
const NOTE_KF = '식품 영양 일반 자료이며 청효·지월리 제품 수치가 아닙니다';
const mrow = r => [r.name, r.origin.replace(/\(.*$/, '') + (/분석/.test(r.origin) ? '·분석' : '·산출'), num(r.kcal), num(r.protein, 1), num(r.fat, 1), num(r.sodium)];
const mhead = ['음식', '측정 방식', '에너지(kcal)', '단백질(g)', '지방(g)', '나트륨(mg)'];
const g = mfds('곰탕', '100g'), sg = mfds('설렁탕', '100g')[0], sm = mfds('설렁탕', '100ml'), dg = mfds('도가니탕', '100g')[0];
const kk = kfic('꼬리곰탕'), kt = kfic('소 부산물, 꼬리, 생것');
const gh = g.find(r => /가정식/.test(r.origin)), go = g.find(r => /외식/.test(r.origin)); // 곰탕 100g 가정식·외식 분석값

const NOTE_BOWL = "자료의 '식품중량' 칸에 적힌 양을 모두 먹는다고 보고 곱한 계산값. 자료가 이 양을 1인분이라고 밝힌 것은 아닙니다. 청효·지월리 제품 수치가 아닙니다";
const okk = mfds('꼬리곰탕'), kkOut = okk.find(r => /외식/.test(r.origin)), kkIn = okk.find(r => /산업체/.test(r.origin)), kkDang = mfds('꼬리곰탕_당면')[0];
const sgk = mfds('사골국', '100g')[0];
const S4 = { kk: serving('꼬리곰탕'), gt: serving('곰탕'), dg: serving('도가니탕'), gb: serving('갈비탕') }; // 식당 음식 1인분
const gb = mfds('갈비탕', '100g')[0];
export const pagesB = [
{
  id: 'nut-4jong', type: 'nutrition', slug: 'gomtang-4jong', rel: 'direct', sources: [MF, OW], refs: ['ref-oesik'], note: NOTE_GEN,
  title: '곰탕·설렁탕·갈비탕·도가니탕·꼬리곰탕, 열량과 나트륨은 얼마나 다를까요?',
  answer: `2012년 식당 음식 자료집의 1인분을 보면 열량은 꼬리곰탕 ${num(S4.kk.kcal)}kcal, 곰탕 ${num(S4.gt.kcal)}kcal, 도가니탕 ${num(S4.dg.kcal)}kcal, 갈비탕 ${num(S4.gb.kcal)}kcal입니다. 나트륨은 갈비탕이 ${num(S4.gb.sodium)}mg으로 가장 많습니다. 설렁탕은 자료집에 없고, 집 음식 분석값이 100g에 ${sg.kcal}kcal입니다.`,
  related: ['gomtang-beom', 'seolleongtang', 'kkorigomtang', 'sagol'],
  blocks: [
    { table: 1, caption: '식당 곰탕류 1인분 (외식 영양성분 자료집, 2012년)', head: ['음식', '1인분', '에너지(kcal)', '나트륨(mg)', '단백질(g)', '지방(g)'], rows: Object.values(S4).map(r => [r.name, `${r.weight}g`, num(r.kcal), num(r.sodium), num(r.protein), num(r.fat)]), source: 'ref-oesik', note: '전국에서 모은 식당 음식을 분석한 대푯값' },
    { p: `갈비탕은 열량이 가장 낮은데 나트륨은 가장 많습니다. 곰탕의 약 ${num(S4.gb.sodium / S4.gt.sodium, 1)}배입니다. 까닭은 자료에서 찾지 못했습니다. 소금을 넣기 전에 쟀는지 넣은 뒤에 쟀는지도 확인하지 못했습니다. 어느 탕이든 상에서 소금을 더 넣으면 그만큼 나트륨이 늘어납니다.` },
    { h2: '집에서 끓인 음식도 순서가 같을까요?' },
    { table: 1, caption: '집 음식을 직접 분석한 값 (식약처 자료, 100g당)', head: ['음식', '에너지(kcal)', '수분(g)', '단백질(g)', '지방(g)', '나트륨(mg)'], rows: [gb, dg, gh, sg].map(r => [r.name, num(r.kcal), num(r.water, 1), num(r.protein, 1), num(r.fat, 1), num(r.sodium)]), source: MF, note: '음식마다 한 줄뿐이라 집마다 다를 수 있음. 꼬리곰탕은 직접 분석한 줄이 없음' },
    { p: `열량 순서는 다릅니다. 집 음식은 갈비탕이 100g에 ${gb.kcal}kcal로 가장 높고 곰탕과 설렁탕이 ${gh.kcal}kcal로 가장 낮습니다. 식당 자료를 100g으로 나누면 곰탕이 약 ${num(Math.round(S4.gt.kcal / S4.gt.weight * 100))}kcal, 갈비탕이 약 ${num(Math.round(S4.gb.kcal / S4.gb.weight * 100))}kcal로 거꾸로입니다. 나트륨은 두 자료 모두 갈비탕이 가장 많습니다. 음식 이름만으로 어느 탕이 가볍다고 정하기 어려운 까닭입니다. 고기와 건더기를 얼마나 담아 쟀는지는 두 자료 모두에서 확인하지 못했습니다.` },
    { p: `같은 곰탕도 차이가 큽니다. 식약처 자료의 식당 곰탕은 100g에 ${go.kcal}kcal, 나트륨 ${go.sodium}mg으로 집 곰탕(${gh.kcal}kcal, ${gh.sodium}mg)보다 열량은 약 ${num(go.kcal / gh.kcal, 1)}배, 나트륨은 약 ${num(go.sodium / gh.sodium, 1)}배입니다. 곰탕 한 그릇만 따로 보시려면 [[gomtang-beom|곰탕 한 그릇의 열량과 나트륨]]에 정리해 두었습니다.` },
  ],
  voice: '청효 한우곰탕의 영양성분 수치는 이 사이트에 싣지 않습니다. 위 표는 식약처가 공개한 일반 음식 자료이고 청효·지월리 제품 수치가 아닙니다. 청효가 직접 확인해 알려 드릴 수 있는 것은 원재료 비율(사골 40, 꼬리 25, 도가니 20, 모둠뼈 15%)과 조미료·추출물·분말을 넣지 않는다는 점입니다. 제품 이야기는 [[@cheonghyo|청효 한우곰탕 소개]]에 있습니다.',
},
{
  id: 'nut-range', type: 'nutrition', slug: 'gomtang-beom', rel: 'direct', sources: [MF, OW], refs: ['ref-oesik'], note: NOTE_GEN,
  title: '곰탕 한 그릇의 열량과 나트륨은 얼마나 될까요?',
  answer: `2012년 식당 음식 자료집에는 곰탕 1인분이 ${S4.gt.weight}g에 ${S4.gt.kcal}kcal, 나트륨 ${S4.gt.sodium}mg으로 적혀 있습니다. 100g으로 나누면 약 ${Math.round(S4.gt.kcal / 7)}kcal입니다. 식약처 음식 자료에서 직접 분석한 곰탕은 100g에 식당 ${go.kcal}kcal, 집 ${gh.kcal}kcal로 더 낮습니다.`,
  related: ['gomtang-4jong', 'seolleongtang', 'kkorigomtang', 'yangji-vs-sagol'],
  blocks: [
    { p: `이 1인분에는 단백질 ${S4.gt.protein}g, 지방 ${S4.gt.fat}g, 탄수화물 ${S4.gt.carb}g이 들어 있습니다. 탄수화물이 이만큼 적어 밥은 빼고 잰 값으로 보입니다. 밥을 말아 드시면 밥의 열량이 더해집니다. 소금을 넣기 전에 쟀는지는 자료에서 확인하지 못했습니다.` },
    { h2: '다른 자료의 곰탕은 얼마일까요?' },
    { table: 1, caption: '직접 분석한 곰탕 (100g당, 자료별)', head: ['자료', '에너지(kcal)', '단백질(g)', '지방(g)', '탄수화물(g)', '나트륨(mg)'], rows: [['식당 곰탕 (2012년 자료집, 100g으로 나눔)', num(Math.round(S4.gt.kcal / 7)), num(S4.gt.protein / 7, 1), num(S4.gt.fat / 7, 1), num(S4.gt.carb / 7, 1), num(Math.round(S4.gt.sodium / 7))], ...[['식당 곰탕 (식약처 음식 자료)', go], ['집 곰탕 (식약처 음식 자료)', gh]].map(([n, r]) => [n, num(r.kcal), num(r.protein, 1), num(r.fat, 1), num(r.carb, 1), num(r.sodium)])], source: MF, note: '첫 줄은 「외식 영양성분 자료집」 1인분 값을 100g으로 나눈 계산값' },
    { p: `같은 100g인데 열량이 ${gh.kcal}kcal에서 ${Math.round(S4.gt.kcal / 7)}kcal까지 벌어집니다. 식약처 자료의 식당 곰탕이 집 곰탕보다 높은 것은 탄수화물 몫이 가장 크고 단백질이 그다음입니다. 2012년 자료집의 곰탕은 단백질과 지방이 가장 많습니다. 무엇을 얼마나 담아 쟀는지는 자료에서 확인하지 못했습니다. 나트륨은 ${Math.round(S4.gt.sodium / 7)}mg에서 ${go.sodium}mg까지이고, 열량이 높다고 나트륨도 높지는 않습니다.` },
    { h2: '적힌 양을 다 먹는다면' },
    { table: 1, caption: '식약처 음식 자료의 곰탕, 적힌 양을 곱한 값', head: ['음식', '적힌 양', '열량(계산)', '나트륨(계산)'], rows: [go, gh].map(r => { const x = bowl(r); return [/외식/.test(r.origin) ? '식당 곰탕' : '집 곰탕', `${num(x.weight)}${x.unit}`, `${num(x.kcal)}kcal`, `${num(x.sodium)}mg`]; }), source: MF, note: NOTE_BOWL },
    { p: `앞의 자료집과 달리 이 자료에 적힌 양은 1인분이라고 되어 있지 않아, 곱한 값은 참고로만 보시면 됩니다. 급식과 외식의 재료량으로 계산만 한 줄도 네 개 있는데, 직접 잰 값이 아니어서 이 쪽에서는 뺐습니다.` },
    { h2: '내가 먹는 곰탕은 어떻게 어림할까요?' },
    { p: '포장 곰탕은 봉지에 영양성분 표시가 있으면 그 숫자가 가장 정확합니다. 1봉 기준인지 100g 기준인지 확인하고, 100g 기준이면 먹는 양만큼 곱하면 됩니다. 식당 곰탕은 표시가 없으면 정확히 알기 어렵습니다. 국물을 남기거나 소금을 덜 넣으면 나트륨은 줄어듭니다.' },
  ],
  voice: '청효는 무쇠 가마솥에서 7시간씩 세 번, 21시간을 끓이고 식혀서 굳은 기름을 걷어 내는 과정을 직접 합니다. 그 과정의 결과를 수치로 확인한 자료가 아직 없어서 이 사이트에는 제품의 영양성분을 싣지 않았습니다. 만드는 과정은 [[@cheonghyo|청효 한우곰탕 소개]]에서 볼 수 있습니다.',
},
{
  id: 'nut-seolleong', type: 'nutrition', slug: 'seolleongtang', rel: 'direct', sources: [MF, OW], refs: ['ref-seolleong', 'ref-gomguk'], note: NOTE_GEN,
  title: '설렁탕 영양은 곰탕과 얼마나 다를까요?',
  answer: `식약처가 집 음식을 분석한 자료에서 설렁탕과 곰탕은 100g에 ${sg.kcal}kcal로 같습니다. 나트륨은 설렁탕 ${sg.sodium}mg, 곰탕 ${gh.sodium}mg이지만, 음식마다 한 줄뿐이라 설렁탕이 늘 싱겁다고 보기는 어렵습니다.`,
  related: ['gomtang-4jong', 'gomtang-beom', 'kkorigomtang', 'kkori-vs-sagol'],
  blocks: [
    { table: 1, caption: '집 음식(가정식) 설렁탕·곰탕·사골국을 분석한 값 (100g당)', head: ['음식', '에너지(kcal)', '수분(g)', '단백질(g)', '지방(g)', '나트륨(mg)'], rows: [sg, gh, sgk].map(r => [r.name, num(r.kcal), num(r.water, 1), num(r.protein, 1), num(r.fat, 1), num(r.sodium)]), source: MF, note: '음식마다 한 줄뿐이라 집마다 다를 수 있음' },
    { p: `설렁탕은 단백질이 ${num(sg.protein, 1)}g으로 곰탕보다 조금 많고, 지방은 ${num(sg.fat, 1)}g으로 조금 적습니다. 사골국은 ${sgk.kcal}kcal로 두 음식의 두 배가 넘습니다. 물이 ${num(sgk.water, 1)}g으로 더 적고 단백질과 지방, 탄수화물(${num(sgk.carb, 1)}g)이 모두 많습니다.` },
    { h2: '설렁탕이 곰탕보다 싱거운 걸까요?' },
    { p: `이 자료만으로는 그렇게 말하기 어렵습니다. 두 음식 모두 한 줄뿐이고, 소금을 넣기 전에 쟀는지도 적혀 있지 않습니다. 상에서 소금을 넣어 드시면 나트륨은 그만큼 늘어납니다.` },
    { h2: '식당 설렁탕 한 그릇은 얼마일까요?' },
    { p: `식당 설렁탕을 직접 분석한 값은 확인한 자료에서 찾지 못했습니다. 집 설렁탕 자료에 적힌 양은 ${num(sg.weight)}g이고, 다 드시면 약 ${num(bowl(sg).kcal)}kcal, 나트륨 ${num(bowl(sg).sodium)}mg입니다. 1인분이라는 표시는 없습니다. 식약처 자료의 나머지 설렁탕 두 줄은 급식 재료량으로 계산한 값이고, 100mL에 초등학교 ${sm.find(r => /초등/.test(r.origin)).kcal}kcal, 산업체 ${sm.find(r => /산업체/.test(r.origin)).kcal}kcal입니다. 곰탕은 식당 1인분 값이 있어 [[gomtang-beom|곰탕 한 그릇의 열량과 나트륨]]에 정리했습니다. 이름이 비슷해도 설렁탕에 그대로 옮겨 읽을 수는 없습니다.` },
    { h2: '재료로는 어떻게 다를까요?' },
    { p: '딱 잘라 나누기 어렵습니다. 한국민족문화대백과사전은 설렁탕을 쇠머리·쇠족·쇠고기·뼈·내장 등을 모두 넣고 오래 고아 만든 곰국이라고 풀이합니다. 같은 사전은 넓은 뜻으로는 쇠머리·사골·도가니·양지머리·내장 등을 섞거나 한 가지만 넣어 여러 시간 곤 국을 곰국(곰탕)이라 부른다고 설명합니다. 겹치는 재료가 많습니다.' },
  ],
  voice: '청효가 만드는 제품은 한우곰탕입니다. 한 봉은 550g이며 가격은 13,000원입니다. 여러 가지 뼈를 섞어 21시간 끓이는 구성이라, 이 쪽의 설렁탕 숫자를 청효 한우곰탕에 그대로 옮겨 읽어서는 안 됩니다. 상세한 제품 정보는 [[@cheonghyo|청효 한우곰탕 소개]]에 있습니다.',
},
{
  id: 'nut-kkori', type: 'nutrition', slug: 'kkorigomtang', rel: 'direct', sources: [KF, MF, OW], refs: ['ref-oesik'], note: NOTE_KF,
  title: '꼬리곰탕의 열량과 나트륨은 얼마이고, 꼬리 생것과는 얼마나 다를까요?',
  answer: `2012년 식당 음식 자료집의 꼬리곰탕 1인분은 ${S4.kk.weight}g에 ${S4.kk.kcal}kcal, 나트륨 ${S4.kk.sodium}mg입니다. 식품 영양정보로 100g씩 견주면 꼬리곰탕은 ${kk.kcal}kcal, 꼬리 생것은 ${kt.kcal}kcal로 꼬리곰탕이 절반보다 적습니다.`,
  related: ['kkori', 'gomtang-4jong', 'gomtang-beom', 'seolleongtang', 'kkori-vs-yangji-yeongyang'],
  blocks: [
    { table: 1, caption: '꼬리 생것과 꼬리곰탕, 뼈국물의 100g당 영양 (식품 영양정보)', head: ['식품', '에너지(kcal)', '수분(g)', '단백질(g)', '지방(g)', '나트륨(mg)'], rows: [kt, kk, kfic('잡뼈국물'), kfic('우족국물, 중량3배물')].map(r => [r.name, num(r.kcal), num(r.water, 1), num(r.protein, 1), num(r.fat, 1), num(r.sodium)]), source: KF, note: NOTE_KF },
    { p: `꼬리곰탕은 꼬리 생것보다 물이 ${num(kk.water - kt.water, 1)}g 많고 지방은 ${num(kt.fat - kk.fat, 1)}g 적습니다. 단백질은 ${num(kt.protein, 1)}g과 ${num(kk.protein, 1)}g으로 차이가 작습니다. 나트륨은 ${kt.sodium}mg과 ${kk.sodium}mg으로 꼬리곰탕이 더 많은데, 소금을 넣고 쟀는지는 자료에 없습니다. 상에서 소금을 더 넣으면 그만큼 늘어납니다. 다만 같은 꼬리를 끓이기 전과 뒤에 잰 값이 아니라, 재료 한 줄과 음식 한 줄을 나란히 놓은 것입니다.` },
    { p: `식당 1인분에는 단백질 ${S4.kk.protein}g, 지방 ${S4.kk.fat}g이 들어 있습니다. 탄수화물은 ${S4.kk.carb}g뿐이라 밥은 빼고 잰 값으로 보입니다. 다른 탕의 1인분은 [[gomtang-4jong|곰탕류 다섯 가지 비교]]에서 볼 수 있습니다.` },
    { h2: '물이 많아서 열량이 낮은 걸까요?' },
    { p: `그것만으로는 다 설명되지 않습니다. 물을 뺀 나머지만 놓고 보면 꼬리 생것은 지방이 ${num(kt.fat / (100 - kt.water) * 100)}%, 꼬리곰탕은 ${num(kk.fat / (100 - kk.water) * 100)}%입니다. 단백질은 거꾸로 ${num(kt.protein / (100 - kt.water) * 100)}%와 ${num(kk.protein / (100 - kk.water) * 100)}%입니다. 물의 차이뿐이라면 이 비율은 같아야 합니다. 기름을 걷어 냈는지, 건더기를 얼마나 담아 쟀는지는 자료에 나오지 않습니다.` },
    { h2: '식약처 자료의 꼬리곰탕은요?' },
    { p: `식약처 음식 자료에도 꼬리곰탕이 세 줄 있습니다. 모두 재료량으로 계산한 값이고 100mL에 ${Math.min(...[kkOut, kkIn, kkDang].map(r => r.kcal))}~${Math.max(...[kkOut, kkIn, kkDang].map(r => r.kcal))}kcal로 폭이 큽니다. 직접 분석한 값이 아니어서 위 표에는 넣지 않았습니다.` },
    { h2: '국물만 잰 값도 있습니다' },
    { p: `식품 영양정보에는 '잡뼈국물'과 '우족국물'이 따로 올라 있습니다. 100g에 잡뼈국물은 ${kfic('잡뼈국물').kcal}kcal, 우족국물은 ${kfic('우족국물, 중량3배물').kcal}kcal입니다. 뼈의 종류가 다르고 잡뼈국물은 물을 얼마나 넣었는지도 적혀 있지 않아, 어느 뼈가 더 진하다고 견줄 수는 없습니다. 꼬리로 끓인 국물만 따로 잰 값은 이 자료에 없습니다.` },
  ],
  voice: '청효 한우곰탕은 꼬리 하나가 주인공인 국물이 아닙니다. 꼬리 25%에 사골 40%, 도가니 20%, 모둠뼈 15%를 함께 씁니다. 위 표의 꼬리곰탕 숫자를 청효 곰탕에 옮겨 읽으면 안 되는 이유입니다. 끓인 뒤에는 식혀서 굳어진 기름을 직접 걷어 내는 과정을 거칩니다. 이 과정의 순서는 [[@cheonghyo|청효 한우곰탕 소개]]에 손질, 끓이고, 식히고, 기름 제거 네 단계로 적혀 있습니다.',
},
{
  id: 'ing-oil', type: 'ingredient', slug: 'deulgireum-chamgireum', rel: 'direct', sources: [KF, OW], refs: ['ref-oil', 'ref-deulgireum'], note: NOTE_KF, voiceBrand: 'jiwolli',
  title: '들기름과 참기름, 막국수에서 어떤 역할을 하고 열량은 어떻게 다를까요?',
  answer: `두 기름은 열량이 거의 같습니다. 100g당 들기름 ${kfic('들기름').kcal}kcal, 참기름 ${kfic('참기름').kcal}kcal이고 둘 다 지방이 99.5g을 넘습니다. 지방의 종류는 서로 다릅니다.`,
  related: ['makguksu-ilingbun', 'memil-gongjeong', 'makguksu-vs-naengmyeon', 'kkori-vs-sagol'],
  blocks: [
    { table: 1, caption: '들기름·참기름과 막국수 재료의 100g당 영양 (식품 영양정보)', head: ['식품', '에너지(kcal)', '수분(g)', '단백질(g)', '지방(g)'], rows: [kfic('들기름'), kfic('참기름'), kfic('메밀 국수, 생것, 삶은것'), kfic('막국수')].map(r => [r.name, num(r.kcal), num(r.water, 1), num(r.protein, 1), num(r.fat, 1)]), source: KF, note: NOTE_KF },
    { p: `두 기름은 열량과 지방의 양이 거의 같습니다. 들기름은 지방 ${num(kfic('들기름').fat, 2)}g에 수분 ${num(kfic('들기름').water, 1)}g, 참기름은 지방 ${num(kfic('참기름').fat, 2)}g에 수분 ${num(kfic('참기름').water, 1)}g입니다. 다른 것은 지방의 종류인데, 아래 표에 따로 정리했습니다.` },
    { p: '두 기름은 원료가 다릅니다. 식품공전에서 압착들기름은 들깨를, 압착참기름은 참깨를 압착해 얻은 기름입니다. 이 쪽은 어느 쪽이 낫다고 정하지 않습니다. 막국수에 두를 때는 원하는 향으로 고르시면 됩니다.' },
    { p: `같은 100g으로 보면 삶은 메밀국수는 ${kfic('메밀 국수, 생것, 삶은것').kcal}kcal, 완성된 막국수는 ${kfic('막국수').kcal}kcal로 기름보다 훨씬 낮습니다. 다만 한 그릇에 면과 기름이 몇 g씩 들어가는지는 이 자료에 없습니다. 그래서 한 그릇 열량에서 면과 기름 가운데 어느 쪽 몫이 큰지는 여기서 말하지 않습니다.` },
    { h2: '지방의 구성은 이만큼 다릅니다' },
    { table: 1, caption: '들기름과 참기름의 지방산 (100g당 g)', head: ['지방산', '들기름', '참기름'], rows: [['포화', 'sfa'], ['단일불포화', 'mufa'], ['다중불포화', 'pufa']].map(([n, k]) => [n, num(kfic('들기름')[k], 1), num(kfic('참기름')[k], 1)]), source: KF, note: NOTE_KF },
    { p: `들기름은 다중불포화지방산이 ${num(kfic('들기름').pufa, 1)}g으로 대부분을 차지합니다. 참기름은 다중불포화 ${num(kfic('참기름').pufa, 1)}g과 단일불포화 ${num(kfic('참기름').mufa, 1)}g이 엇비슷합니다. 짜기 전 씨앗은 100g당 지방이 말린 들깨 ${num(kfic('들깨, 말린것').fat, 1)}g, 말린 흰참깨 ${num(kfic('참깨, 흰깨, 말린것').fat, 1)}g입니다. 씨앗에는 단백질과 탄수화물도 함께 들어 있고, 기름으로 짜면 거의 지방만 남습니다.` },
    { h2: '들기름은 어디에 두어야 할까요?' },
    { table: 1, caption: '짜낸 들기름을 온도별로 보관한 시험 (농촌진흥청, 2016년)', head: ['보관 온도', '결과'], rows: [['25℃', '20주부터 산가와 과산화물가가 급격히 늘어남'], ['4℃', '40주까지 산가와 과산화물가에 변화가 없음']], source: 'ref-deulgireum', note: '산가와 과산화물가는 기름이 얼마나 산패했는지 보는 값' },
    { p: '농촌진흥청은 이 시험을 바탕으로 들기름을 오래 둘 때는 냉장고처럼 4℃ 이하인 곳에 두라고 안내합니다. 이 시험은 들기름만 잰 것입니다. 뚜껑을 여닫으며 쓰는 병의 기한을 알려 주지는 않으니, 사 온 기름은 병에 적힌 보관 방법을 먼저 봐 주세요. 참기름은 직사광선을 피하고 온도 변화가 없는 서늘한 곳에 두라는 안내가 같은 자료에 있습니다.' },
  ],
  voice: '지월리 메밀향의 메뉴에는 고소한 들기름 막국수와 향긋한 참기름 막국수가 있고, 두 가지 모두 11,000원입니다. 매장은 직접 뽑은 메밀면과 직접 짜낸 기름을 내세웁니다. 기름이 서로 다른 두 메뉴라서, 처음 가는 손님이 향의 차이를 확인하기에 좋은 구성입니다. 경기도 광주시 초월읍 설월길36번길 12 1층에 있고 일요일은 쉽니다. 안내는 [[@visit|지월리 메밀향 방문 안내]]에서 볼 수 있습니다.',
},
];
