// 레시피 3쪽 + 메밀 3쪽 + 소비자가격 비교 1쪽. 레시피 원문(재료·단계)은 식약처 공개 자료를 그대로 쓰고 data-public 으로 표시한다.
import { mfds, kfic, bowl, recipe, cons, num, won } from './data.mjs';
const MF = 'mfds-food-nutrition', KF = 'kfic-nutrition', RC = 'cookrcp01', CO = 'ekape-hanwoo-consumer-2026', OW = 'cheonghyo-owner';
const NOTE_GEN = '식약처 일반 음식 자료이며 청효·지월리 제품 수치가 아닙니다';
const NOTE_KF = '식품 영양 일반 자료이며 청효·지월리 제품 수치가 아닙니다';
const orig = r => r.origin.replace(/\(.*$/, '') + (/분석/.test(r.origin) ? '·분석' : '·산출');
const steps = r => r.steps.map(x => x.replace(/^\d+\.\s*/, '').replace(/\s*\n\s*/g, ' '));
const yg = recipe('양지해장국'), ig = recipe('인삼갈비탕'), yk = recipe('맑은육개장');
const recipeTable = (cap, rows) => ({ table: 1, caption: cap, head: ['재료', '분량'], rows, source: RC, note: '식약처 공개 레시피 원문의 재료' });
const mk100 = mfds('국수_막국수'), mkj = mfds('국수_쟁반막국수'), mkm = mfds('막국수'), bmk = mfds('비빔막국수'), mul = mfds('물냉면').find(r => /외식/.test(r.origin)), bnm = mfds('비빔냉면').find(r => /외식/.test(r.origin));
const mkOut = mkm.find(r => /외식/.test(r.origin));
const mg = n => kfic(n);
const grains = ['메밀, 도정, 생것', '메밀, 도정, 가루', '메밀 국수, 생것', '메밀 국수, 생것, 삶은것', '메밀 국수, 말린것', '메밀 국수, 말린것, 삶은것'].map(mg);
const C5 = ['안심', '등심', '설도', '양지', '갈비'].map(p => ({ p, c: cons(p, '1++등급') }));
// 100g·100mL 값에 자료에 적힌 전체 양을 곱한 한 그릇 줄
const bowlRow = (label, r) => { const x = bowl(r); return [label, `${num(x.weight, x.weight % 1 ? 1 : 0)}${x.unit}`, `${num(x.kcal)}kcal`, `${num(x.sodium)}mg`]; };
const NOTE_BOWL = "자료의 '식품중량' 칸에 적힌 양을 모두 먹는다고 보고 곱한 계산값. 자료가 이 양을 1인분이라고 밝힌 것은 아닙니다. 청효·지월리 제품 수치가 아닙니다";
const mkBowls = [...mk100, ...mkj, ...mkm, ...bmk], bk = mkBowls.map(r => bowl(r).kcal), bn = mkBowls.map(r => bowl(r).sodium);
const pick = (list, re) => list.find(r => re.test(r.origin));
const nmHome = pick(mfds('냉면_물냉면'), /가정/), nbHome = pick(mfds('냉면_비빔냉면'), /가정/), mkHome = pick(mk100, /가정/), mkEat = pick(mk100, /외식/);
export const pagesC = [
{
  id: 'rec-yangji', type: 'recipe', slug: 'yangji-haejangguk', rel: 'direct', sources: [RC, OW],
  title: '양지해장국은 어떻게 끓일까요? 곰탕 국물과는 무엇이 다를까요?',
  answer: '쇠고기 육수에 양지와 채소를 넣고 간장으로 간을 하는 맑은 국입니다. 식약처 레시피 표기로 열량은 ' + yg.kcal + 'kcal, 나트륨은 ' + yg.na + 'mg입니다.',
  related: ['yangji', 'yangji-vs-sagol', 'malgeun-yukgaejang', 'gomtang-4jong'],
  blocks: [
    recipeTable('양지해장국 재료 (식약처 레시피)', [['쇠고기육수', '30g'], ['느타리버섯', '10g'], ['애호박', '20g'], ['청양고추', '1g'], ['대파', '10g'], ['방울토마토', '80g'], ['콩나물', '50g'], ['다진 마늘', '8g'], ['저염국간장', '2.5g'], ['소금', '0.5g']]),
    { steps: steps(yg), h: '만드는 순서 (식약처 레시피 원문)', public: true },
    { p: `이 레시피는 육수를 먼저 끓이고 거기서 건진 양지를 썰어 쓰는 구조입니다. 재료 표에서 가장 많이 들어가는 것은 방울토마토(80g)와 콩나물(50g)이고, 간은 저염국간장 2.5g과 소금 0.5g으로 약하게 잡습니다. 레시피가 표기한 열량은 ${yg.kcal}kcal, 나트륨은 ${yg.na}mg입니다.` },
    { p: `곰탕 국물로 바꿔 끓일 때 달라지는 점은 크게 두 가지입니다. 첫째는 육수를 내는 단계가 빠진다는 것입니다. 이미 끓여 둔 곰탕 국물을 쓰면 양지를 삶아 건지는 1단계 앞의 시간이 줄어듭니다. 둘째는 간입니다. 곰탕 국물은 뼈에서 우러난 맛이 이미 진하기 때문에 레시피의 간장과 소금을 그대로 넣기 전에 국물의 간을 먼저 보고 조절하는 편이 안전합니다.` },
    { p: '채소를 넣는 순서도 눈여겨볼 만합니다. 단단한 애호박과 버섯을 먼저, 콩나물과 대파, 방울토마토를 나중에 넣는 구성이라 채소의 식감이 남습니다. 국물이 이미 진한 상태에서는 채소가 국물 맛을 가리지 않도록 양을 줄여도 무방합니다.' },
  ],
  voice: '청효 한우곰탕은 조미료·추출물·분말을 넣지 않고 한우뼈와 21시간으로 맛을 냅니다. 육수를 내는 일부터 하는 이 레시피와 달리 국물이 이미 끓여진 제품이어서, 요리에 쓸 때 간을 먼저 보라고 적은 이유도 여기에 있습니다. 한 봉은 550g이고 가격은 13,000원입니다. 제품을 어떻게 끓였는지는 [[@cheonghyo|청효 한우곰탕 소개]]에 순서대로 적었습니다.',
},
{
  id: 'rec-galbitang', type: 'recipe', slug: 'insam-galbitang', rel: 'direct', sources: [RC, OW],
  title: '인삼갈비탕은 어떻게 끓일까요? 곰탕과는 무엇이 다를까요?',
  answer: '소 갈비를 핏물 빼 데친 뒤 인삼·표고·대추 등과 함께 끓이는 국물 요리입니다. 식약처 레시피 표기로 열량은 ' + ig.kcal + 'kcal, 나트륨은 ' + ig.na + 'mg입니다.',
  related: ['yangji-haejangguk', 'malgeun-yukgaejang', 'gomtang-beom', 'kkori'],
  blocks: [
    recipeTable('인삼갈비탕 재료 (식약처 레시피)', [['소고기(갈비)', '300g'], ['인삼', '2뿌리'], ['당면', '50g'], ['표고버섯', '1개'], ['달걀', '1개'], ['대추', '3알'], ['양파', '50g'], ['파', '30g'], ['마늘', '30g'], ['설탕', '10g'], ['저염간장', '20g']]),
    { steps: steps(ig), h: '만드는 순서 (식약처 레시피 원문)', public: true },
    { p: `갈비탕은 핏물 빼기가 출발점입니다. 찬물에 갈비를 담가 핏물을 빼고 끓는 물에 데쳐 낸 뒤 표고·양파·마늘·인삼을 넣어 우린 국물에 다시 갈비를 넣습니다. 레시피는 한 번 데친 갈비를 국물에 다시 넣는 방식이라 국물이 탁해지지 않는 쪽으로 짜였습니다. 열량은 ${ig.kcal}kcal로 이 쪽의 다른 레시피보다 높은데, 갈비 300g과 당면이 들어 있기 때문입니다.` },
    { p: `곰탕은 뼈에서 우러난 국물이 중심이고 갈비탕은 갈비 살과 뼈를 같이 먹는 구성이라는 점이 다릅니다. 이 레시피처럼 인삼과 대추를 더하면 국물에 약재의 향이 얹혀서 곰탕의 담백한 맛과는 성격이 달라집니다. 곰탕 국물을 바탕으로 갈비를 따로 삶아 합치는 방법도 가능하지만, 이 쪽에서 소개하는 순서는 식약처 레시피의 원래 방식입니다.` },
    { p: `나트륨은 저염간장 20g에서 주로 나오며 ${ig.na}mg으로 표기됐습니다. 국물까지 모두 마시느냐에 따라 실제로 먹는 양은 달라지니, 간장을 줄이고 마지막에 맛을 보며 더하는 순서를 권하는 것이 일반적입니다.` },
  ],
  voice: '청효 한우곰탕의 한 봉은 550g이고 1++ 한우 사골과 꼬리, 도가니, 모둠뼈를 섞어 끓인 것입니다. 갈비탕처럼 갈비를 고르고 핏물을 빼는 일이 들어가지 않는 대신, 손질한 뼈를 무쇠 가마솥에서 7시간씩 세 번 끓이고 식혀 기름을 걷어 내는 시간이 들어갑니다. 곰탕과 갈비탕 중 무엇이 낫다는 이야기는 아니고 만드는 방식이 다르다는 이야기입니다. [[@cheonghyo|청효 한우곰탕 소개]]를 함께 보세요.',
},
{
  id: 'rec-yukgaejang', type: 'recipe', slug: 'malgeun-yukgaejang', rel: 'direct', sources: [RC, OW],
  title: '맑은 육개장은 어떻게 끓일까요? 곰탕 국물로 끓이면 어떨까요?',
  answer: '소고기 양지로 국물을 내 체에 거르고, 고사리와 채소를 더해 맑게 끓이는 육개장입니다. 식약처 레시피 표기로 열량은 ' + yk.kcal + 'kcal, 나트륨은 ' + yk.na + 'mg입니다.',
  related: ['yangji-haejangguk', 'insam-galbitang', 'yangji', 'gomtang-4jong'],
  blocks: [
    recipeTable('맑은 육개장 재료 (식약처 레시피)', [['고사리', '25g'], ['무', '20g'], ['대파', '20g'], ['양파', '20g'], ['팽이버섯', '10g'], ['볶은소금', '1g'], ['다진 마늘', '10g'], ['국물용 소고기 양지', '75g'], ['국물용 물', '300g'], ['국물용 마늘·청양고추', '20g·25g']]),
    { steps: steps(yk), h: '만드는 순서 (식약처 레시피 원문)', public: true },
    { p: `이 레시피의 특징은 맑은 국물입니다. 양지 ${75}g과 물 300g, 마늘, 청양고추로 먼저 국물을 내고 체에 걸러 맑게 만든 뒤 찢은 양지와 채소를 올립니다. 소금은 볶은소금 1g에 불과하고, 칼칼한 맛은 청양고추에서, 감칠맛은 다진 마늘과 대파에서 얻는 구성입니다. 열량은 ${yk.kcal}kcal로 이 쪽의 레시피 세 가지 중 가장 가볍습니다.` },
    { p: '육개장은 보통 붉고 진한 국물을 떠올리지만, 이 레시피는 고춧가루를 쓰지 않고 맑게 끓이는 쪽입니다. 곰탕 국물을 바탕으로 쓴다면 국물 내는 첫 단계를 건너뛰고 양지만 따로 삶아 찢어 올리는 방법이 가능합니다. 이때 곰탕의 국물이 이미 진하므로 청양고추와 마늘의 양은 처음에는 줄이고 맛을 보며 더하는 편이 좋습니다.' },
    { p: `나트륨은 ${yk.na}mg으로 세 레시피 가운데 중간입니다. 레시피의 팁에는 국간장 대신 다진 마늘·대파·후추·맛간장으로 염도를 낮추면서 감칠맛을 보탰다고 적혀 있어, 간을 줄이는 방법에 대한 힌트를 줍니다.` },
  ],
  voice: '청효 한우곰탕은 조미료도, 추출물도, 분말도 넣지 않고 만듭니다. 이 레시피가 염도를 낮추려고 마늘과 대파로 감칠맛을 더하는 것과 방향은 닮았지만 방법은 다릅니다. 청효는 한우뼈와 오랜 시간으로 국물의 맛을 완성하고, 끓인 뒤에는 식혀서 굳은 기름까지 걷어 냅니다. 조리법을 바꾸기보다 제품을 만든 순서를 있는 그대로 알려 드리는 것이 원칙이며, [[@story|대표 인사]]에 그 생각이 있습니다.',
},
{
  id: 'bw-bowl', type: 'buckwheat', slug: 'makguksu-ilingbun', rel: 'direct', sources: [MF, KF, OW], note: NOTE_GEN, voiceBrand: 'jiwolli',
  title: '막국수 한 그릇의 열량과 나트륨은 얼마나 될까요?',
  answer: `식약처 자료에서 막국수는 100g당 ${Math.min(...[...mk100, ...mkj].map(r => r.kcal))}~${Math.max(...[...mk100, ...mkj].map(r => r.kcal))}kcal로, 가정식·외식·쟁반막국수에 따라 두 배 넘게 갈립니다. 자료에 적힌 양을 다 먹는다고 보면 ${num(Math.min(...bk))}~${num(Math.max(...bk))}kcal, 나트륨은 ${num(Math.min(...bn))}~${num(Math.max(...bn))}mg입니다.`,
  related: ['makguksu-vs-naengmyeon', 'memil-gongjeong', 'deulgireum-chamgireum', 'gomtang-beom'],
  blocks: [
    { table: 1, caption: '막국수의 영양 (식약처 음식 영양 자료)', head: ['음식', '측정 방식', '기준량', '에너지(kcal)', '나트륨(mg)'], rows: [...mk100, ...mkj, ...mkm, ...bmk].map(r => [r.name.replace('국수_', ''), orig(r), r.basis, num(r.kcal), num(r.sodium)]), source: MF, note: '100g 기준과 100mL 기준은 서로 직접 비교할 수 없음' },
    { g5: 1, label: '100g당 열량 (kcal), 막국수 계열', rows: [...mk100, ...mkj].sort((a, b) => b.kcal - a.kcal).map(r => [`${r.name.replace('국수_', '')}·${/가정/.test(r.origin) ? '가정식' : '외식'}`, r.kcal, num(r.kcal), false]), source: MF },
    { p: `막국수는 가정식 분석값이 100g에 ${mk100.find(r => /가정/.test(r.origin)).kcal}kcal, 외식 분석값이 ${mk100.find(r => /외식/.test(r.origin)).kcal}kcal로 두 배 넘게 갈립니다. 쟁반막국수는 ${mkj[0].kcal}kcal에 나트륨 ${mkj[0].sodium}mg입니다. 왜 차이가 나는지는 자료에 나와 있지 않습니다.` },
    { p: `100mL 기준으로는 외식 산출값이 ${mkOut.kcal}kcal, 산업체 급식이 ${mkm.find(r => /산업체/.test(r.origin)).kcal}kcal, 중·고등학교 급식이 ${mkm.find(r => /중고등/.test(r.origin)).kcal}kcal입니다. 세 값 모두 재료량으로 계산한 것입니다. 한 그릇의 총량은 면의 양과 국물을 얼마나 마시는가에 따라 달라지므로 어느 줄도 지월리 메밀향의 한 그릇을 뜻하지 않습니다.` },
    { p: `식품 영양정보의 막국수 한 줄(100g당 ${kfic('막국수').kcal}kcal, 수분 ${num(kfic('막국수').water, 1)}g)도 하나의 참고값입니다.` },
    { h2: '적힌 양을 다 먹는다면' },
    { table: 1, caption: '막국수, 자료에 적힌 양을 곱한 값', head: ['음식', '적힌 양', '열량(계산)', '나트륨(계산)'], rows: [...mkBowls].sort((a, b) => bowl(b).kcal - bowl(a).kcal).map(r => bowlRow(`${r.name.replace('국수_', '')} (${orig(r)})`, r)), source: MF, note: NOTE_BOWL },
    { p: `식약처 자료에는 음식마다 '식품중량'이 적혀 있어서 100g 값에 곱해 볼 수 있습니다. 곱한 값은 가정식 분석값(${num(mkHome.weight)}g)이 ${num(bowl(mkHome).kcal)}kcal로 가장 높습니다. 100mL 기준 줄끼리 보면, 100mL당 가장 높던 중·고등학교 급식(${pick(mkm, /중고등/).kcal}kcal)은 적힌 양이 ${num(pick(mkm, /중고등/).weight, 1)}mL라 곱한 값은 ${num(bowl(pick(mkm, /중고등/)).kcal)}kcal로 가장 낮습니다.` },
    { p: `나트륨은 외식 분석값이 ${num(bowl(mkEat).sodium)}mg으로 가장 높습니다. 100g에는 ${mkEat.sodium}mg으로 가정식(${mkHome.sodium}mg)보다 낮은데, 적힌 양이 ${num(mkEat.weight)}g으로 훨씬 많아서입니다. 이 계산은 국물과 양념까지 남김없이 먹었을 때의 값입니다. 국물을 남기면 실제로 먹는 양은 이보다 적습니다.` },
  ],
  voice: '지월리 메밀향의 막국수는 들기름, 참기름, 황태비빔, 비빔, 한우 사골 물막국수 다섯 가지이고 값은 10,000원에서 12,000원입니다. 매장은 면을 직접 뽑는 자가제면 막국수집입니다. 위 표의 어느 줄도 이 다섯 메뉴를 잰 값이 아니고, 영양 정보가 확인된 자료가 없어 지월리 메뉴의 열량은 적지 않습니다. 메뉴와 길 안내는 [[@jiwolli|지월리 메밀향 소개]]에서 볼 수 있습니다.',
},
{
  id: 'bw-vs-naeng', type: 'buckwheat', slug: 'makguksu-vs-naengmyeon', rel: 'direct', sources: [MF, OW], refs: ['ref-makguksu', 'ref-naengmyeon'], note: NOTE_GEN, voiceBrand: 'jiwolli',
  title: '막국수와 냉면, 한 그릇 열량과 나트륨은 얼마나 다를까요?',
  answer: `외식 기준 100mL당 열량은 비빔막국수 ${bmk[0].kcal}kcal, 비빔냉면 ${bnm.kcal}kcal로 막국수 쪽이 조금 높고, 나트륨은 비빔막국수 ${bmk[0].sodium}mg, 비빔냉면 ${bnm.sodium}mg으로 막국수 쪽이 ${Math.round((bmk[0].sodium / bnm.sodium - 1) * 100)}% 높습니다.`,
  related: ['makguksu-ilingbun', 'memil-gongjeong', 'deulgireum-chamgireum', 'gomtang-4jong', 'memil-soba-mukguk'],
  blocks: [
    { g4: 1, label: '막국수와 냉면, 외식 산출값 100mL당 비교', a: '막국수', b: '냉면', source: MF, rows: [['비빔 열량 (kcal)', bmk[0].kcal, bnm.kcal, num(bmk[0].kcal), num(bnm.kcal)], ['비빔 나트륨 (mg)', bmk[0].sodium, bnm.sodium, num(bmk[0].sodium), num(bnm.sodium)], ['막국수·물냉면 열량 (kcal)', mkOut.kcal, mul.kcal, num(mkOut.kcal), num(mul.kcal)], ['막국수·물냉면 나트륨 (mg)', mkOut.sodium, mul.sodium, num(mkOut.sodium), num(mul.sodium)]] },
    { table: 1, caption: '막국수와 냉면의 외식 산출값 (식약처 음식 영양 자료, 100mL 기준)', head: ['음식', '에너지(kcal)', '단백질(g)', '지방(g)', '나트륨(mg)'], rows: [bmk[0], bnm, mkOut, mul].map(r => [r.name, num(r.kcal), num(r.protein, 1), num(r.fat, 1), num(r.sodium)]), source: MF },
    { p: `두 음식을 같은 기준(외식, 100mL)에 놓으면 비빔 쪽은 막국수가 열량 ${bmk[0].kcal}kcal로 냉면(${bnm.kcal}kcal)보다 높고 나트륨도 ${bmk[0].sodium}mg 대 ${bnm.sodium}mg으로 높습니다. 반대로 국물이 있는 쪽은 물냉면(${mul.kcal}kcal)이 막국수(${mkOut.kcal}kcal)보다 높게 나옵니다. 막국수와 냉면 중 어느 쪽이 더 가볍다고 단정하기 어렵다는 뜻입니다.` },
    { p: '이 값은 모두 레시피의 재료량으로 산출한 숫자입니다. 같은 냉면이라도 급식 산출값에서는 물냉면이 78~83kcal, 나트륨 361~369mg으로 외식과 상당히 다르게 나옵니다.' },
    { h2: '적힌 양을 다 먹는다면' },
    { table: 1, caption: '막국수와 냉면, 자료에 적힌 양을 곱한 값', head: ['음식', '적힌 양', '열량(계산)', '나트륨(계산)'], rows: [bowlRow('비빔막국수 (외식·산출)', bmk[0]), bowlRow('비빔냉면 (외식·산출)', bnm), bowlRow('막국수 (외식·산출)', mkOut), bowlRow('물냉면 (외식·산출)', mul), bowlRow('막국수 (가정식·분석)', mkHome), bowlRow('물냉면 (가정식·분석)', nmHome), bowlRow('비빔냉면 (가정식·분석)', nbHome)], source: MF, note: NOTE_BOWL },
    { p: `외식 산출값으로는 물냉면이 ${num(bowl(mul).kcal)}kcal로 막국수(${num(bowl(mkOut).kcal)}kcal)보다 높습니다. 가정식을 분석한 값에서는 반대로 막국수가 ${num(bowl(mkHome).kcal)}kcal, 물냉면이 ${num(bowl(nmHome).kcal)}kcal입니다. 같은 식약처 자료 안에서도 어느 줄을 고르느냐에 따라 답이 바뀝니다. "냉면이 막국수보다 가볍다"거나 그 반대라고 한마디로 말하기 어려운 까닭입니다.` },
    { h2: '숫자 말고, 음식으로는 무엇이 다를까요?' },
    { table: 1, caption: '백과사전이 설명하는 막국수와 냉면', head: ['구분', '막국수', '냉면'], rows: [['면', '메밀가루를 익반죽해 만든 국수', '메밀가루에 녹말을 조금 섞어 눌러 뽑은 국수'], ['국물', '동치미·나박김치 같은 김칫국물, 식힌 육수를 섞기도 함', '쇠고기 육수, 꿩이나 닭 국물, 동치미 국물 또는 섞은 것'], ['이름난 곳', '강원도', '평양, 함흥, 진주']], source: 'ref-naengmyeon', note: '막국수 칸은 같은 사전 「막국수」, 냉면 칸은 「냉면」 항목' },
    { p: '한국민족문화대백과사전은 막국수를 메밀국수를 김칫국물에 말아 먹는 강원도 향토음식으로 풀이합니다. 원래 밤참으로 많이 먹다가 차츰 점심으로도 먹게 되었다고 합니다. 냉면은 차게 식힌 국물에 국수를 만 음식이고, 메밀이 많이 나는 북쪽 지방에서 발달했다고 적었습니다. 함흥냉면처럼 감자녹말 면에 회를 올려 비비는 냉면도 있어, 냉면이라고 모두 메밀면은 아닙니다.' },
  ],
  voice: '지월리 메밀향은 막국수 전문점이어서 냉면은 팔지 않습니다. 메뉴는 고소한 들기름 막국수 11,000원, 향긋한 참기름 막국수 11,000원, 황태 비빔 막국수 12,000원, 비빔 막국수 10,000원, 한우 사골 물막국수 10,000원입니다. 같은 면의 막국수라도 비비는 쪽과 국물이 있는 쪽이 있어 위 비교의 비빔과 물이 그대로 대응합니다. 메뉴와 영업시간은 [[@visit|지월리 메밀향 방문 안내]]에서 볼 수 있습니다.',
},
{
  id: 'bw-grain', type: 'buckwheat', slug: 'memil-gongjeong', rel: 'direct', sources: [KF, OW], note: NOTE_KF, voiceBrand: 'jiwolli',
  title: '메밀이 가루가 되고 국수가 되고 삶기면, 영양은 어떻게 바뀔까요?',
  answer: `100g 기준으로 메밀 도정 생것은 ${mg('메밀, 도정, 생것').kcal}kcal이고, 삶은 메밀국수는 ${mg('메밀 국수, 생것, 삶은것').kcal}kcal로 3분의 1 수준입니다. 가장 큰 이유는 삶는 동안 수분이 늘기 때문입니다.`,
  related: ['makguksu-ilingbun', 'makguksu-vs-naengmyeon', 'deulgireum-chamgireum', 'gomtang-beom', 'memil-soba-mukguk'],
  blocks: [
    { table: 1, caption: '메밀의 형태별 100g당 영양 (식품 영양정보)', head: ['식품', '에너지(kcal)', '수분(g)', '단백질(g)', '탄수화물(g)', '지방(g)'], rows: grains.map(r => [r.name, num(r.kcal), num(r.water, 1), num(r.protein, 1), num(r.carb, 1), num(r.fat, 1)]), source: KF, note: NOTE_KF },
    { g5: 1, label: '메밀 형태별 100g당 열량 (kcal)', rows: [...grains].sort((a, b) => b.kcal - a.kcal).map(r => [r.name.replace('메밀 국수', '국수').replace('메밀, 도정', '도정'), r.kcal, num(r.kcal), /삶은것/.test(r.name)]), source: KF, note: '굵은 막대는 삶은 것' },
    { p: `메밀 도정 생것은 수분이 ${num(mg('메밀, 도정, 생것').water, 1)}g이고 열량이 ${mg('메밀, 도정, 생것').kcal}kcal입니다. 가루로 빻으면 수분이 ${num(mg('메밀, 도정, 가루').water, 1)}g으로 줄어 열량이 ${mg('메밀, 도정, 가루').kcal}kcal로 오릅니다. 이것은 가루가 더 영양가 있다는 뜻이 아니라 같은 100g 안에 물이 덜 들어 있다는 뜻입니다.` },
    { p: `국수로 만든 생면은 수분이 ${num(mg('메밀 국수, 생것').water, 1)}g, 열량이 ${mg('메밀 국수, 생것').kcal}kcal이고, 이것을 삶으면 수분이 ${num(mg('메밀 국수, 생것, 삶은것').water, 1)}g으로 크게 늘어 열량이 ${mg('메밀 국수, 생것, 삶은것').kcal}kcal로 내려갑니다. 말린 국수는 수분이 ${num(mg('메밀 국수, 말린것').water, 1)}g이라 ${mg('메밀 국수, 말린것').kcal}kcal로 국수 가운데 가장 높고, 삶으면 ${mg('메밀 국수, 말린것, 삶은것').kcal}kcal가 됩니다. 같은 메밀도 형태에 따라 100g의 의미가 이렇게 다릅니다.` },
    { p: `단백질도 비슷하게 움직입니다. 도정 생것은 ${num(mg('메밀, 도정, 생것').protein, 1)}g, 삶은 생면은 ${num(mg('메밀 국수, 생것, 삶은것').protein, 1)}g입니다. 식당에서 막국수를 먹을 때 접하는 것은 마지막 줄들, 즉 삶은 면입니다. 메밀국수에 메밀 가루가 얼마나 들어가는지는 가게마다 다르고, 자료에도 함량이 구분되어 있지 않다는 점을 알아 두세요.` },
  ],
  voice: '지월리 메밀향은 면을 직접 뽑는 자가제면 막국수집입니다. 다만 메뉴에 쓰는 메밀의 함량이나 반죽 비율, 산지는 확인된 자료가 없어 이 사이트에 적지 않습니다. 위 표처럼 일반 자료로 설명할 수 있는 것은 메밀이 가루가 되고 면이 되고 삶기는 동안 수분이 얼마나 바뀌는가 하는 사실이고, 그것을 이 매장의 숫자로 오해하지 않도록 구분해 두었습니다. 면을 뽑는 곳 안내는 [[@jiwolli|지월리 메밀향 소개]]에 있습니다.',
},
{
  id: 'cmp-trend', type: 'cmp', slug: 'sobija-gagyeok-heureum', rel: 'direct', sources: [CO, OW], refs: ['ref-unit'],
  title: '1++ 한우, 5월부터 10월까지 소비자가격은 어떻게 움직였을까요?',
  answer: `5개 부위 1++ 소비자가격은 5월부터 10월까지 모두 올랐고, 가장 많이 오른 부위는 ${(() => { const r = C5.map(x => [x.p, x.c.v[5] / x.c.v[0] - 1]).sort((a, b) => b[1] - a[1])[0]; return `${r[0]}(약 ${Math.round(r[1] * 100)}%)`; })()}입니다.`,
  related: ['yangji', 'grade-gap', 'buwi-gyeongrakga', 'sagol'],
  blocks: [
    { g4: 1, label: '1++ 한우 소비자가격, 5월과 10월 (100g당 원)', a: '5월', b: '10월', source: CO, rows: C5.map(x => [x.p, x.c.v[0], x.c.v[5], num(x.c.v[0]), num(x.c.v[5])]) },
    { table: 1, caption: '1++ 한우 부위별 소비자가격 변화 (2026년 5월 → 10월)', head: ['부위', '5월(원)', '10월(원)', '오른 정도'], rows: C5.map(x => [x.p, num(x.c.v[0]), num(x.c.v[5]), `${Math.round((x.c.v[5] / x.c.v[0] - 1) * 100)}%`]), source: CO, note: '단위 원/100g(축산유통정보 표기 기준)' },
    { g3: 1, label: '1++ 양지와 설도의 달별 소비자가격', months: C5[0].c.months, series: [{ name: '양지', v: cons('양지', '1++등급').v }, { name: '설도', v: cons('설도', '1++등급').v }], source: CO, unit: '원/100g' },
    { p: `부위마다 오른 폭이 다릅니다. 안심은 ${num(C5[0].c.v[0])}원에서 ${num(C5[0].c.v[5])}원으로, 갈비는 ${num(C5[4].c.v[0])}원에서 ${num(C5[4].c.v[5])}원으로 올랐고, 국이나 탕에 많이 넣는 양지는 ${num(C5[3].c.v[0])}원에서 ${num(C5[3].c.v[5])}원이 되었습니다. 이 값은 100g 단위의 소매 가격으로, 도매 경락가와는 별개의 자료입니다.` },
    { p: '무엇 때문에 올랐는지는 이 자료에 나오지 않아, 이 쪽은 방향과 폭만 보여 드립니다. 소비자가격은 가게와 지역, 판매 방식에 따라 달라지므로 실제 구매가는 이 숫자와 다를 수 있습니다.' },
    { verdict: '1++ 한우의 소비자가격은 5월에서 10월 사이 부위를 가리지 않고 올랐고, 오름폭은 부위마다 달랐습니다. 구매 시기를 고를 때는 이 흐름을 참고만 하세요.' },
  ],
  voice: '청효 한우곰탕은 1++ 등급 한우를 씁니다. 이 쪽에서 보듯 같은 1++ 등급의 소매가격도 여섯 달 사이에 부위마다 움직임이 달랐습니다. 청효 한우곰탕 한 봉(550g)의 가격은 13,000원입니다. 소매 시세가 움직인 것과 제품 가격을 연결해 말할 근거는 없어서 이 쪽에서는 따로 잇지 않습니다. 가격은 판매처의 최신 정보로 확인해 주세요. [[@cheonghyo|청효 한우곰탕 소개]]에서 스마트스토어로 이어집니다.',
},
];
