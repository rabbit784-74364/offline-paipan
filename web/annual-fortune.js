import { LunarUtil, Solar } from '../repos/MingPan/node_modules/lunar-javascript/lunar.js';
import { BRANCH_RELATIONS, STEM_ELEMENTS } from '../repos/MingPan/src/mingpan/core/constants/bazi.ts';

const themes = {
  比肩: {
    title: '自主推进与同辈协作',
    work: '选一项能独立负责的目标，和同伴先划清分工，再同步进度。',
    money: '共同支出提前约定分摊方式，给个人预算留出余量。',
    people: '保留彼此的自主空间，把期待和边界说清楚。',
  },
  劫财: {
    title: '竞争、合作与资源分配',
    work: '面对同类竞争，先厘清自己的优势，把精力放到可验证的成果上。',
    money: '涉及借贷、垫付或合伙支出时，先确认金额、责任与退出方式。',
    people: '遇到利益分歧时尽早沟通，避免因人情模糊约定。',
  },
  食神: {
    title: '稳定输出与创意积累',
    work: '给作品、技能练习或长期项目留出固定时间，用阶段成果积累反馈。',
    money: '把工具和兴趣支出列进预算，按实际使用频率决定投入。',
    people: '用共同活动增进交流，也为独处和休息留出时间。',
  },
  伤官: {
    title: '表达、改进与试错',
    work: '把改进想法做成小样或试点，用事实说明问题与方案。',
    money: '为新项目设置试错额度和检查点，逐步决定是否追加投入。',
    people: '表达不同意见时，先说具体问题，再给对方回应的空间。',
  },
  偏财: {
    title: '拓宽渠道与筛选机会',
    work: '适度接触跨团队项目或新合作，先核实资源、条件和交付要求。',
    money: '把临时进账和固定收入分开记录，按稳定现金流安排日常支出。',
    people: '多认识不同圈子的人，对临时邀约按时间和能力作取舍。',
  },
  正财: {
    title: '经营主业与整理现金流',
    work: '把精力放在核心职责上，用清晰的里程碑衡量进展。',
    money: '复盘固定收支和储备目标，给全年较大的开支提前留出预算。',
    people: '涉及共同目标时，先讨论各自愿意投入的时间和资源。',
  },
  七杀: {
    title: '应对压力与明确优先级',
    work: '把高压任务拆成可交付的小步骤，尽早确认权限和截止时间。',
    money: '先覆盖确定的支出，为临时变化留出缓冲。',
    people: '在时间紧张时主动说明近况，遇到分歧先给彼此冷静时间。',
  },
  正官: {
    title: '职责、规则与长期目标',
    work: '梳理考核、申请或学习节点，提前准备需要的成果和材料。',
    money: '定期核对合同、账单和到期事项，避免遗漏已承诺的支出。',
    people: '把承诺落实到具体时间与行动，同时预留调整余地。',
  },
  偏印: {
    title: '深入研究与建立方法',
    work: '集中攻克一个专业问题，定期把查到的资料转成可用成果。',
    money: '分阶段安排工具、订阅和进修预算，复盘已买资源的使用情况。',
    people: '遇到难以判断的事情，可以找不同背景的人交叉验证。',
  },
  正印: {
    title: '学习、巩固与借助支持',
    work: '为进修或补基础排出时间，主动向有经验的人请教和复盘。',
    money: '安排学习支出时明确用途和周期，把重复项目合并。',
    people: '维护能互相支持的关系，需要协助时把请求说得具体。',
  },
};

const branchRelations = [
  ['六合', BRANCH_RELATIONS.harmony],
  ['相冲', BRANCH_RELATIONS.clash],
  ['相害', BRANCH_RELATIONS.harm],
];
const stemPairs = ['甲己', '乙庚', '丙辛', '丁壬', '戊癸'];

function relations(left, right) {
  const [leftStem, leftBranch] = left;
  const [rightStem, rightBranch] = right;
  const matches = [];
  if (leftStem !== rightStem && stemPairs.some(pair => pair.includes(leftStem) && pair.includes(rightStem))) {
    matches.push(`${leftStem}${rightStem}相合`);
  }
  for (const [label, pairs] of branchRelations) {
    if (pairs[leftBranch]?.includes(rightBranch) || pairs[rightBranch]?.includes(leftBranch)) {
      matches.push(`${leftBranch}${rightBranch}${label}`);
    }
  }
  if (left === right) matches.push('干支相同');
  return matches.join('、');
}

function termBoundaries(year) {
  return Array.from({ length: 13 }, (_, index) => {
    const month = index + 2;
    // Each Gregorian month has one "jie" before the 18th.
    const jie = Solar.fromYmd(year + Math.floor((month - 1) / 12), (month - 1) % 12 + 1, 18)
      .getLunar().getPrevJie();
    return { name: jie.getName(), solar: jie.getSolar() };
  });
}

function luckPeriods(birth, gender, start, end, pillar, tenGod) {
  const yun = birth.getLunar().getEightChar().getYun(gender === 'male' ? 1 : 0, 2);
  const first = yun.getStartSolar();
  const firstDate = first.toYmdHms();
  const lines = [];
  if (start < firstDate) lines.push(`未起大运（起运时间 ${firstDate.slice(0, 16)}）`);
  for (const period of yun.getDaYun(13).slice(1)) {
    const periodStart = first.nextYear((period.getIndex() - 1) * 10).toYmdHms();
    const periodEnd = first.nextYear(period.getIndex() * 10).toYmdHms();
    if (periodEnd <= start || periodStart >= end) continue;
    const ganZhi = period.getGanZhi();
    const interaction = relations(pillar, ganZhi);
    lines.push(`${ganZhi}大运（${tenGod(ganZhi[0])}，${periodStart.slice(0, 16)}至${periodEnd.slice(0, 16)}）`
      + (interaction ? ` · 与流年${interaction}` : ''));
  }
  if (end > first.nextYear(120).toYmdHms()) lines.push('超出已排大运范围');
  return lines;
}

export function calculateAnnualFortune({ year, month, day, hour, minute, gender }, targetYear) {
  if (!Number.isInteger(targetYear) || targetYear < 1600 || targetYear > 2200) {
    throw new Error('目标流年请填写 1600 至 2200 之间的整数年份。');
  }
  const birth = Solar.fromYmdHms(year, month, day, hour, minute, 0);
  const birthDate = birth.toYmdHms();
  const boundaries = termBoundaries(targetYear);
  const start = boundaries[0].solar.toYmdHms();
  const end = boundaries[12].solar.toYmdHms();
  if (birthDate >= end) throw new Error('目标流年早于出生时间，请选择出生后仍在进行的流年。');

  const chart = birth.getLunar().getEightChar();
  const pillars = [chart.getYear(), chart.getMonth(), chart.getDay(), chart.getTime()];
  const dayStem = chart.getDayGan();
  const tenGod = stem => LunarUtil.SHI_SHEN[dayStem + stem];
  const yearLunar = boundaries[0].solar.getLunar();
  const pillar = yearLunar.getYearInGanZhiExact();
  const yearTenGod = tenGod(pillar[0]);
  const theme = themes[yearTenGod];
  const hidden = LunarUtil.ZHI_HIDE_GAN[pillar[1]].map(stem => `${stem}${tenGod(stem)}`).join('、');
  const natalRelations = pillars.flatMap((natalPillar, index) => {
    const interaction = relations(pillar, natalPillar);
    return interaction ? [`${'年月日时'[index]}柱 ${natalPillar} · ${interaction}`] : [];
  });
  const months = boundaries.slice(0, -1).flatMap(({ name, solar }, index) => {
    const next = boundaries[index + 1].solar;
    if (next.toYmdHms() <= birthDate) return [];
    const monthPillar = solar.getLunar().getMonthInGanZhiExact();
    const god = tenGod(monthPillar[0]);
    return [`${monthPillar}月 · ${name} ${solar.toYmd()}至${next.toYmd()} · ${god} · ${themes[god].title}`];
  });
  return {
    text: [
      `${targetYear}年 ${pillar}流年运势`,
      `北京时间 ${start}（立春）至 ${end}（次年立春）`,
      '以下为传统八字规则解读，仅供民俗参考。',
      '',
      '【本命与流年】',
      `出生：${birthDate.slice(0, 16)}`,
      `四柱（年／月／日／时）：${pillars.join('　')}`,
      `日主：${dayStem}${STEM_ELEMENTS[dayStem]} · 流年天干十神：${yearTenGod}`,
      `流年地支藏干及十神：${hidden}`,
      ...(natalRelations.length ? ['流年与原局', ...natalRelations] : ['流年与原局：未见合、冲、害或同柱']),
      '',
      '【流年内的大运】',
      ...luckPeriods(birth, gender, start > birthDate ? start : birthDate, end, pillar, tenGod),
      '',
      '【年度解读】',
      `主题：${theme.title}`,
      `事业与学业：${theme.work}`,
      `财务：${theme.money}`,
      `感情与人际：${theme.people}`,
      '',
      '【节令月】',
      ...months,
      '',
      '口径：立春交年，按十二个节交月，起运以节气时差折算。年度和月度主题按对应天干十神解读。',
    ].join('\n'),
  };
}
