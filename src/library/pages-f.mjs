// 4차 공개 묶음(12-14): 양지 영양 3쪽 + 꼬리·양지 영양 비교 1쪽 + 메밀 국물 음식 1쪽.
// 영양 수치는 식품산업클러스터진흥원 식품 영양정보와 식약처 음식 영양 자료의 일반값이며 청효·지월리 제품 수치가 아니다.
// 식품 영양정보의 100g 기준: 원자료 설명에 단위가 없어(P-01 U-09) 수분·단백질·지방·탄수화물·회분 합이 100g 안팎인지로 확인해 적는다.
// "무첨가"는 새로 쓰지 않는다(총괄 기준 12-13).
import { mfds, kfic, serving, num } from './data.mjs';
const KF = 'kfic-nutrition', MF = 'mfds-food-nutrition', OW = 'cheonghyo-owner';
const NOTE_KF = '식품 영양 일반 자료이며 청효·지월리 제품 수치가 아닙니다';
const NOTE_GEN = '식약처 일반 음식 자료이며 청효·지월리 제품 수치가 아닙니다';
const sum = r => r.water + r.protein + r.fat + (r.carb || 0) + r.ash;
const n1 = v => num(v, 1);
const kHead = ['식품', '에너지(kcal)', '수분(g)', '단백질(g)', '지방(g)'];
const kRow = (label, r) => [label, num(r.kcal), n1(r.water), n1(r.protein), n1(r.fat)];
const Y = g => kfic(`소고기, 한우(${g}등급), 양지(양지머리), 생것`), U = g => kfic(`소고기, 한우(${g}등급), 양지(업진살), 생것`);
const y1pp = Y('1++'), y1 = Y('1'), y3 = Y('3'), u1pp = U('1++'), u1 = U('1'), u3 = U('3');
const SUB = ['양지머리', '업진살', '앞치마살', '업진안살', '차돌박이', '치마살', '치마양지'].map(s => ({ s, r: kfic(`소고기, 한우(1등급), 양지(${s}), 생것`) }));
const subMax = SUB.reduce((a, b) => (b.r.fat > a.r.fat ? b : a)), subMin = SUB.reduce((a, b) => (b.r.fat < a.r.fat ? b : a));
const ys = kfic('소고기, 한우, 양지, 생것'), yb = kfic('소고기, 한우, 양지, 삶은것'), yg = kfic('소고기, 한우, 양지, 구운것(팬)'), kt = kfic('소 부산물, 꼬리, 생것'), kkt = kfic('꼬리곰탕');
const YALL = [y1pp, y3, u1pp, u3, ...SUB.map(x => x.r)]; // 등급·세부 부위가 적힌 한우 양지 생것
const sumNote = rs => `표의 각 줄은 수분·단백질·지방·탄수화물·회분을 더하면 ${num(Math.min(...rs.map(sum)), 1)}~${num(Math.max(...rs.map(sum)), 1)}g이 되어 100g 기준 값으로 읽었습니다`;
// 물의 몫만(또는 물과 지방의 몫을) 익힌 것에 맞췄을 때 생것의 100g당 값이 어떻게 되는지
const onlyWater = (raw, ck) => { const k = (100 - ck.water) / (100 - raw.water); return { protein: raw.protein * k, fat: raw.fat * k }; };
const waterFat = (raw, ck) => raw.protein * (100 - ck.water - ck.fat) / (100 - raw.water - raw.fat);
const SY = { yield: 62.33, water: [65.43, 50.06], protein: [19.58, 28.30], fat: [8.49, 19.36], keep: 90.36 }; // ref-suyuk 표 1·2·4, 양지머리(육우 1등급)
const soba = mfds('메밀소바')[0], mukOut = mfds('메밀묵국').find(r => /외식/.test(r.origin)), onm = mfds('메밀국수_온면')[0], mukA = mfds('묵국_메밀묵')[0];
const mkEat = mfds('국수_막국수').find(r => /외식/.test(r.origin)), mkHome = mfds('국수_막국수').find(r => /가정/.test(r.origin)), mkTray = mfds('국수_쟁반막국수')[0]; // 막국수 100g 분석값
const sMk = serving('막국수'), nd = kfic('메밀 국수, 생것, 삶은것'), mukK = kfic('메밀묵, 생것');

export const pagesF = [
{
  id: 'nut-yangji-grade', type: 'nutrition', slug: 'yangji-deunggeup-yeongyang', rel: 'direct', sources: [KF, OW], note: NOTE_KF,
  title: '1++ 양지와 3등급 양지, 100g당 지방은 얼마나 다를까요?',
  answer: `식품 영양정보에서 한우 양지 가운데 양지머리는 생것 100g에 지방이 1++ 등급 ${n1(y1pp.fat)}g, 1등급 ${n1(y1.fat)}g, 3등급 ${n1(y3.fat)}g입니다. 열량도 ${y1pp.kcal}kcal, ${y1.kcal}kcal, ${y3.kcal}kcal로 등급이 높을수록 높았습니다.`,
  related: ['yangji', 'yangji-sobuwi-yeongyang', 'grade-gap', 'yangji-salmeun-yeongyang'],
  blocks: [
    { table: 1, caption: '등급별 한우 양지 생것의 100g당 영양 (식품 영양정보)', head: kHead, rows: [kRow('양지머리 1++등급', y1pp), kRow('양지머리 1등급', y1), kRow('양지머리 3등급', y3), kRow('업진살 1++등급', u1pp), kRow('업진살 1등급', u1), kRow('업진살 3등급', u3)], source: KF, note: sumNote([y1pp, y1, y3, u1pp, u1, u3]) },
    { g5: 1, label: '양지머리·업진살 생것 100g당 지방 (g)', rows: [['업진살 1++등급', u1pp.fat, n1(u1pp.fat), true], ['업진살 1등급', u1.fat, n1(u1.fat), false], ['양지머리 1++등급', y1pp.fat, n1(y1pp.fat), true], ['양지머리 1등급', y1.fat, n1(y1.fat), false], ['업진살 3등급', u3.fat, n1(u3.fat), false], ['양지머리 3등급', y3.fat, n1(y3.fat), false]].sort((a, b) => b[1] - a[1]), source: KF, note: NOTE_KF },
    { h2: '1++ 등급과 1등급은 차이가 클까요?' },
    { p: `3등급과의 차이보다는 훨씬 작습니다. 양지머리 지방은 1++ 등급이 1등급보다 ${n1(y1pp.fat - y1.fat)}g 많고, 3등급보다는 ${n1(y1pp.fat - y3.fat)}g 많습니다. 업진살도 1등급과는 ${n1(u1pp.fat - u1.fat)}g, 3등급과는 ${n1(u1pp.fat - u3.fat)}g 차이입니다. 열량도 1등급과는 양지머리 ${y1pp.kcal - y1.kcal}kcal, 업진살 ${u1pp.kcal - u1.kcal}kcal 차이뿐입니다. 1+등급과 2등급 양지는 이 자료에 없습니다.` },
    { h2: '지방 말고 다른 것도 달라질까요?' },
    { p: `3등급과 견주면 주로 수분이 다릅니다. 양지머리 1++ 등급은 3등급보다 수분이 ${n1(y3.water - y1pp.water)}g, 단백질이 ${n1(y3.protein - y1pp.protein)}g 적습니다. 1++ 등급과 1등급 사이는 다릅니다. 수분은 거의 같고, 단백질이 양지머리는 ${n1(y1.protein - y1pp.protein)}g, 업진살은 ${n1(u1.protein - u1pp.protein + 1e-9)}g 적습니다.` },
    { p: `3등급과의 열량 차이는 거의 지방으로 설명됩니다. 지방 1g을 9kcal로 치면 양지머리의 지방 차이 ${n1(y1pp.fat - y3.fat)}g은 약 ${Math.round((y1pp.fat - y3.fat) * 9)}kcal이고, 표의 열량 차이는 ${y1pp.kcal - y3.kcal}kcal입니다.` },
    { p: '표의 값은 날것 100g 기준이고, 등급과 부위마다 한 줄씩입니다. 몇 마리를 잰 값인지는 적혀 있지 않습니다. 같은 1등급이라도 양지 안의 어느 부위인지에 따라 차이가 큽니다. [[yangji-sobuwi-yeongyang|양지 일곱 부위 비교]]에서 볼 수 있습니다.' },
  ],
  voice: `여기 적은 지방과 열량은 한우 양지를 등급별로 잰 일반 값입니다. 청효 한우곰탕의 영양으로 옮겨 읽으면 안 됩니다. 청효 곰탕 국물은 1++ 등급 한우 뼈로 냅니다. 어떤 뼈를 어떤 비율로 넣는지는 [[@cheonghyo|청효 한우곰탕 소개]]에 있습니다.`,
},
{
  id: 'nut-yangji-sub', type: 'nutrition', slug: 'yangji-sobuwi-yeongyang', rel: 'direct', sources: [KF, OW], refs: ['ref-yangji'], note: NOTE_KF,
  title: '양지 안의 일곱 부위, 100g당 열량과 지방은 어떻게 다를까요?',
  answer: `식품 영양정보에서 1등급 한우 양지 일곱 부위의 생것 100g을 견주면, 지방은 ${subMax.s}가 ${n1(subMax.r.fat)}g으로 가장 많고 ${subMin.s}가 ${n1(subMin.r.fat)}g으로 가장 적습니다. 열량은 ${subMin.s} ${subMin.r.kcal}kcal, ${subMax.s} ${subMax.r.kcal}kcal입니다.`,
  related: ['yangji', 'yangji-deunggeup-yeongyang', 'yangji-salmeun-yeongyang', 'satae-vs-yangji'],
  blocks: [
    { table: 1, caption: '한우 1등급 양지 일곱 부위 생것의 100g당 영양 (식품 영양정보)', head: kHead, rows: [...SUB].sort((a, b) => b.r.fat - a.r.fat).map(x => kRow(x.s, x.r)), source: KF, note: sumNote(SUB.map(x => x.r)) },
    { g5: 1, label: '1등급 양지 부위별 생것 100g당 열량 (kcal)', rows: SUB.map(x => [x.s, x.r.kcal, num(x.r.kcal), x === subMax]).sort((a, b) => b[1] - a[1]), source: KF, note: NOTE_KF },
    { h2: '열량 차이는 어디에서 올까요?' },
    { p: `거의 지방에서 옵니다. ${subMax.s}는 ${subMin.s}보다 지방이 ${n1(subMax.r.fat - subMin.r.fat)}g 많습니다. 지방 1g을 9kcal로 치면 약 ${Math.round((subMax.r.fat - subMin.r.fat) * 9)}kcal입니다. 단백질은 ${subMax.s}가 ${n1(subMin.r.protein - subMax.r.protein)}g 적어, 그만큼(1g에 4kcal)을 빼면 표의 열량 차이 ${subMax.r.kcal - subMin.r.kcal}kcal와 거의 같습니다. 지방이 많은 부위일수록 수분은 적습니다.` },
    { p: `같은 자료에는 등급과 세부 부위를 적지 않은 한우 양지 생것도 한 줄 있습니다. 100g에 ${ys.kcal}kcal, 지방 ${n1(ys.fat)}g으로 일곱 부위의 가장 낮은 값과 높은 값 사이에 있습니다. 부위 이름을 알면 위 표에서 더 가까운 값을 찾을 수 있습니다.` },
    { h2: '국거리로는 어느 부위를 고를까요?' },
    { table: 1, caption: '양지 세부 부위와 알맞은 요리 (축산물품질평가원 잡지)', head: ['부위', '알맞은 요리'], rows: [['양지머리', '오래 끓이는 전골·탕, 조림, 장조림'], ['치마양지, 앞치마살', '육개장, 장조림'], ['차돌박이, 업진살, 업진안살, 치마살', '구이. 등급이 낮은 업진안살은 국거리']], source: 'ref-yangji', note: '잡지 내용을 줄여 적음' },
    { p: '표의 값은 모두 날것 100g 기준이고 부위마다 한 줄씩입니다. 1++ 등급과 3등급은 이 자료에 양지머리와 업진살만 있고, [[yangji-deunggeup-yeongyang|등급별 양지 영양]]에서 따로 볼 수 있습니다.' },
  ],
  voice: `이 쪽의 일곱 부위 숫자는 정육점이나 마트에서 고기를 고를 때 참고할 일반 자료입니다. 청효 한우곰탕을 잰 값이 아니니 제품의 열량이나 지방으로 읽지 말아 주세요. 청효 곰탕은 뼈를 고아 국물을 내는 음식이라 날고기 표와는 기준도 다릅니다. 제품 소개는 [[@cheonghyo|청효 한우곰탕 소개]]에 있습니다.`,
},
{
  id: 'nut-yangji-cook', type: 'nutrition', slug: 'yangji-salmeun-yeongyang', rel: 'direct', sources: [KF, OW], refs: ['ref-suyuk'], note: NOTE_KF,
  title: '양지를 삶으면 100g당 단백질이 왜 늘어날까요?',
  answer: `삶은 고기는 무게가 줄어, 같은 100g에 단백질이 더 많이 담기기 때문입니다. 식품 영양정보에서 한우 양지 100g당 단백질은 생것 ${n1(ys.protein)}g, 삶은 것 ${n1(yb.protein)}g입니다. 단백질이 새로 생긴 것은 아닙니다.`,
  related: ['yangji', 'yangji-deunggeup-yeongyang', 'yangji-sobuwi-yeongyang', 'kkorigomtang'],
  blocks: [
    { table: 1, caption: '한우 양지의 조리 상태별 100g당 영양 (식품 영양정보)', head: kHead, rows: [kRow('양지 생것', ys), kRow('양지 삶은 것', yb), kRow('양지 구운 것(팬)', yg)], source: KF, note: sumNote([ys, yb, yg]) },
    { g5: 1, label: '한우 양지 100g당 단백질 (g)', rows: [['삶은 것', yb.protein, n1(yb.protein), true], ['구운 것(팬)', yg.protein, n1(yg.protein), false], ['생것', ys.protein, n1(ys.protein), false]], source: KF, note: NOTE_KF },
    { h2: '생고기 100g을 삶으면 단백질은 얼마나 남을까요?' },
    { p: `${n1(yb.protein)}g이 아닙니다. ${n1(yb.protein)}g은 삶은 뒤에 무게를 단 고기 100g의 값입니다. 생고기 100g은 삶으면 100g보다 가벼워집니다. 양지머리를 500g씩 나누어 삶고, 삶기 전과 뒤의 무게와 성분을 잰 2014년 연구가 있어 숫자를 옮겨 보았습니다. 논문 본문에는 육우 1등급이라고 적혀 있습니다.` },
    { table: 1, caption: '육우 양지머리를 1시간 삶은 시험 (2014년 연구)', head: ['잰 것', '삶기 전', '삶은 뒤'], rows: [['무게', '100%', `${n1(SY.yield)}%`], ['100g당 수분', `${n1(SY.water[0])}g`, `${n1(SY.water[1])}g`], ['100g당 단백질', `${n1(SY.protein[0])}g`, `${n1(SY.protein[1])}g`], ['생고기 100g에서 나온 고기의 단백질(계산)', `${n1(SY.protein[0])}g`, `${n1(SY.protein[1] * SY.yield / 100)}g`]], source: 'ref-suyuk', note: '500g을 물 3,000mL에 넣고 95℃ 안팎에서 1시간 삶음. 마지막 줄은 삶은 뒤 무게와 100g당 단백질을 곱한 계산값' },
    { p: `생고기 100g은 삶은 뒤 ${n1(SY.yield)}g이 됐습니다. 100g당 단백질은 ${n1(SY.protein[0])}g에서 ${n1(SY.protein[1])}g으로 커졌지만, 줄어든 무게를 곱하면 ${n1(SY.protein[1] * SY.yield / 100)}g입니다. 100g당 숫자는 커졌지만, 이 시험에서 고기에 남은 단백질은 생고기 때보다 조금 적었습니다. 논문은 고기에 남은 단백질을 약 ${num(SY.keep)}%로 적었습니다.` },
    { h2: '물이 빠진 것만으로 설명될까요?' },
    { p: `식품 영양정보의 한우 양지는 물만으로 다 설명되지 않습니다. 생고기에서 물만 빠져 수분이 ${n1(yb.water)}g이 됐다고 치고, 단백질이 몇 g이 되는지 계산해 보았습니다.` },
    { table: 1, caption: '한우 양지 생것에서 물과 지방의 몫만 바꿔 본 계산 (100g당 g)', head: ['구분', '단백질', '지방'], rows: [['생것 (자료)', n1(ys.protein), n1(ys.fat)], ['물만 빠졌다고 친 계산', n1(onlyWater(ys, yb).protein), n1(onlyWater(ys, yb).fat)], ['지방의 몫까지 맞춘 계산', n1(waterFat(ys, yb)), n1(yb.fat)], ['삶은 것 (자료)', n1(yb.protein), n1(yb.fat)]], source: KF, note: '가운데 두 줄은 생것의 값으로 우리가 계산한 숫자' },
    { p: `물만 빠졌다면 단백질은 ${n1(onlyWater(ys, yb).protein)}g에 그쳐야 합니다. 그런데 자료의 삶은 것은 ${n1(yb.protein)}g입니다. 삶은 것은 100g 안에서 지방의 몫도 생것보다 작습니다. 이것까지 맞추면 ${n1(waterFat(ys, yb))}g으로 자료와 가까워집니다.` },
    { p: `다만 생것과 삶은 것이 같은 고깃덩이인지는 자료에 적혀 있지 않습니다. 앞에서 본 2014년 시험은 지방이 100g당 ${n1(SY.fat[0])}g에서 ${n1(SY.fat[1])}g으로 오히려 높게 나왔고, 연구진은 이를 실험 오차로 보면서, 익힌 고기의 어느 자리를 떼어 쟀는지도 까닭일 수 있다고 적었습니다. 그래서 삶을 때 지방이 얼마나 줄거나 느는지는 이 두 자료로 말할 수 없습니다.` },
    { h2: '팬에 구우면 다를까요?' },
    { p: `구운 양지의 단백질은 100g당 ${n1(yg.protein)}g으로 삶은 것보다 적습니다. 수분은 ${n1(yg.water)}g으로 삶은 것(${n1(yb.water)}g)과 비슷한데 지방이 ${n1(yg.fat)}g으로 더 많습니다. 열량도 구운 것이 ${yg.kcal}kcal로 삶은 것 ${yb.kcal}kcal보다 높습니다.` },
  ],
  voice: `이 쪽의 숫자는 일반 한우와 육우 양지를 잰 값이고, 청효 곰탕의 영양이 아닙니다. 청효 한우곰탕은 사골·꼬리·도가니·모둠뼈로 국물을 냅니다. 뼈를 오래 끓이면 국물이 얼마나 진해지는지는 [[sagol|사골 쪽]]에 연구 자료로 정리했습니다.`,
},
{
  id: 'cmp-kkori-yangji-nut', type: 'cmp', slug: 'kkori-vs-yangji-yeongyang', rel: 'direct', sources: [KF, OW], note: NOTE_KF,
  title: '꼬리와 양지, 날것 100g의 영양은 얼마나 비슷할까요?',
  answer: `식품 영양정보에서 날것 100g은 꼬리 ${kt.kcal}kcal, 한우 양지 ${ys.kcal}kcal로 열량이 거의 같습니다. 지방도 꼬리 ${n1(kt.fat)}g, 양지 ${n1(ys.fat)}g으로 비슷하고, 단백질은 양지가 ${n1(ys.protein - kt.protein)}g 많습니다. 다만 같은 무게를 사면 꼬리는 먹는 부분이 절반쯤입니다.`,
  related: ['yangji-vs-kkori', 'kkorigomtang', 'yangji-salmeun-yeongyang', 'kkori'],
  blocks: [
    { g4: 1, label: '꼬리와 한우 양지, 생것 100g당 영양', a: '꼬리', b: '양지', source: KF, rows: [['열량 (kcal)', kt.kcal, ys.kcal, num(kt.kcal), num(ys.kcal)], ['단백질 (g)', kt.protein, ys.protein, n1(kt.protein), n1(ys.protein)], ['지방 (g)', kt.fat, ys.fat, n1(kt.fat), n1(ys.fat)], ['수분 (g)', kt.water, ys.water, n1(kt.water), n1(ys.water)]] },
    { table: 1, caption: '꼬리와 한우 양지의 생것 100g당 영양 (식품 영양정보)', head: ['항목', '꼬리 생것', '한우 양지 생것', '차이(양지-꼬리)'], rows: [['에너지(kcal)', num(kt.kcal), num(ys.kcal), num(ys.kcal - kt.kcal)], ['수분(g)', n1(kt.water), n1(ys.water), n1(ys.water - kt.water)], ['단백질(g)', n1(kt.protein), n1(ys.protein), n1(ys.protein - kt.protein)], ['지방(g)', n1(kt.fat), n1(ys.fat), n1(ys.fat - kt.fat)], ['나트륨(mg)', num(kt.sodium), num(ys.sodium), num(ys.sodium - kt.sodium)]], source: KF, note: sumNote([kt, ys]) },
    { p: `여기 쓴 양지는 등급과 세부 부위가 적히지 않은 한 줄입니다. 같은 자료에서 [[yangji-deunggeup-yeongyang|등급]]과 [[yangji-sobuwi-yeongyang|세부 부위]]를 나눈 한우 양지 생것 ${YALL.length}줄은 100g에 ${Math.min(...YALL.map(r => r.kcal))}~${Math.max(...YALL.map(r => r.kcal))}kcal로 폭이 큽니다. 어떤 양지를 고르느냐에 따라 꼬리와의 차이도 달라집니다. 꼬리는 한 줄뿐이고, 한우인지는 적혀 있지 않습니다.` },
    { h2: '같은 무게를 사면 먹는 양도 같을까요?' },
    { p: `같은 자료에 꼬리의 폐기율은 ${kt.refuse}, 양지의 폐기율은 ${ys.refuse}으로 적혀 있습니다. 폐기율은 보통 산 무게에서 먹지 않고 버리는 부분이 몇 %인지를 나타냅니다. 이 자료에는 단위가 적혀 있지 않지만 %로 읽으면, 꼬리 1kg에서 먹는 부분은 ${1000 * (1 - kt.refuse / 100)}g쯤이고 양지는 버리는 부분이 없습니다. 꼬리에서 무엇을 버리는 부분으로 보았는지는 적혀 있지 않습니다.` },
    { p: `위 표를 버리는 부분을 뺀 100g으로 읽으면, 산 무게 100g으로 친 꼬리는 ${Math.round(kt.kcal * (1 - kt.refuse / 100))}kcal쯤입니다. 이 자료에 그 기준이 따로 적혀 있지는 않아 어림으로 보시면 됩니다.` },
    { h2: '익히면 어떻게 달라질까요?' },
    { p: `삶은 양지는 100g에 ${yb.kcal}kcal, 단백질 ${n1(yb.protein)}g, 지방 ${n1(yb.fat)}g입니다. 꼬리는 삶은 고기만 잰 값이 같은 자료에 없고, 국물 음식인 꼬리곰탕이 100g에 ${kkt.kcal}kcal로 올라 있습니다. 둘은 고기와 국이라 바로 견줄 수 없습니다. 양지는 [[yangji-salmeun-yeongyang|삶은 양지]] 쪽에, 꼬리는 [[kkorigomtang|꼬리곰탕]] 쪽에 따로 정리했습니다.` },
    { verdict: `이 두 줄로 보면 날것 100g의 열량과 지방은 꼬리와 양지가 거의 같고, 단백질은 양지가 조금 많습니다. 같은 무게를 사면 먹는 부분은 꼬리가 절반쯤입니다.` },
  ],
  voice: `청효 한우곰탕 국물에 쓰는 뼈 가운데 꼬리는 25%로 사골 다음으로 큰 몫입니다. 꼬리의 성분이 국물에 얼마나 옮겨 가는지 잰 자료가 이 자료실에 없어, 여기서 청효 곰탕의 영양을 말하지 않습니다. 국물에 쓰는 뼈와 끓이는 방식은 [[@cheonghyo|청효 한우곰탕 소개]]에 있습니다.`,
},
{
  id: 'bw-soba', type: 'buckwheat', slug: 'memil-soba-mukguk', rel: 'direct', sources: [MF, KF, OW], refs: ['ref-oesik'], note: NOTE_GEN, voiceBrand: 'jiwolli',
  title: '메밀소바·메밀묵국·막국수, 열량과 나트륨은 얼마나 다를까요?',
  answer: `식약처 자료에서 직접 분석한 값을 보면 100g당 메밀묵국은 ${mukA.kcal}kcal에 나트륨 ${mukA.sodium}mg, 식당 막국수는 ${mkEat.kcal}kcal에 ${mkEat.sodium}mg, 집에서 만든 막국수는 ${mkHome.kcal}kcal에 ${mkHome.sodium}mg입니다. 일반 메밀소바는 재료량으로 계산한 값만 있습니다.`,
  related: ['makguksu-ilingbun', 'makguksu-vs-naengmyeon', 'memil-gongjeong', 'deulgireum-chamgireum'],
  blocks: [
    { table: 1, caption: '메밀 음식을 직접 분석한 값 (식약처 자료, 100g당)', head: ['음식', '구분', '에너지(kcal)', '수분(g)', '탄수화물(g)', '나트륨(mg)'], rows: [['메밀묵국', mukA], ['메밀국수 온면', onm], ['막국수', mkEat], ['막국수', mkHome], ['쟁반막국수', mkTray]].map(([n, r]) => [n, /외식/.test(r.origin) ? '식당 음식' : '집 음식', num(r.kcal), n1(r.water), n1(r.carb), num(r.sodium)]), source: MF, note: '줄마다 자료 하나의 값이라 가게나 집마다 다를 수 있음' },
    { p: `다섯 줄 가운데 메밀묵국의 열량이 가장 낮습니다. 100g 가운데 ${n1(mukA.water)}g이 물이기 때문입니다. 같은 막국수도 식당 음식과 집 음식의 값이 두 배 넘게 다릅니다. 물의 양도 ${n1(mkEat.water)}g과 ${n1(mkHome.water)}g으로 다릅니다.` },
    { h2: '메밀소바는 왜 표에 없을까요?' },
    { p: `식약처 자료의 일반 메밀소바는 실제 음식을 잰 값이 아니라 재료량으로 계산한 값입니다. 100mL에 ${soba.kcal}kcal, 나트륨 ${soba.sodium}mg으로 적혀 있습니다. 직접 분석한 줄은 '마제소바' 간편조리세트 하나뿐입니다. 한 회사 제품이라 메밀소바를 대표하는 값으로 쓰지 않았습니다.` },
    { p: `계산한 값은 조심해서 봐야 합니다. 메밀묵국도 식당 음식으로 계산한 줄은 100mL에 ${mukOut.kcal}kcal로, 직접 분석한 ${mukA.kcal}kcal보다 훨씬 높습니다. 이 줄은 '메밀묵 무침'이라는 다른 음식과 열량, 나트륨, 적힌 양이 모두 같습니다. 국물이 있는 묵국의 값으로 읽기는 어렵습니다.` },
    { h2: '식당 막국수 한 그릇에는 얼마나 들어 있을까요?' },
    { p: `2012년 「외식 영양성분 자료집」에는 막국수 1인분이 ${num(sMk.weight)}g에 ${num(sMk.kcal)}kcal, 나트륨 ${num(sMk.sodium)}mg으로 적혀 있습니다. 100g으로 나누면 약 ${num(Math.round(sMk.kcal / sMk.weight * 100))}kcal라 위 표의 식당 막국수와 다릅니다. 같은 식당 막국수도 자료마다 값이 이만큼 다릅니다. 메밀소바와 메밀묵국은 이 자료집에 없습니다. 자세한 비교는 [[makguksu-ilingbun|막국수 한 그릇의 열량과 나트륨]]에 있습니다.` },
    { h2: '나트륨은 면에 있을까요, 국물과 양념에 있을까요?' },
    { p: `면보다는 국물과 양념 쪽에 많을 것으로 보입니다. 식품 영양정보에서 삶은 메밀국수 100g의 나트륨은 ${nd.sodium}mg, 메밀묵은 ${mukK.sodium}mg으로, 식약처 자료의 막국수 100g(${mkEat.sodium}~${mkHome.sodium}mg)보다 훨씬 적습니다. 다만 국물과 양념만 따로 잰 값은 아닙니다. 국물을 남기면 그만큼 덜 드시게 됩니다.` },
  ],
  voice: `지월리 메밀향은 막국수집이라 메밀소바와 메밀묵국은 메뉴에 없습니다. 이 쪽의 숫자는 식약처와 식품 영양정보의 일반 음식 값이며, 지월리 음식을 재서 얻은 값이 아닙니다. 국물 있는 메밀을 찾으시면 한우 사골 물막국수가 있습니다. 메뉴와 영업시간은 [[@jiwolli|지월리 메밀향 소개]]에서 보실 수 있습니다.`,
},
];
