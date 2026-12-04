import {
  calculateBazi, calculateZiwei, calculateLiuyao, calculateMeihua, calculateDaliuren, calculateQimen,
} from '../repos/MingPan/src/index.ts';
import { Lunar, Solar } from '../repos/MingPan/node_modules/lunar-javascript/lunar.js';
import { ConverterFactory, Locale } from 'opencc-js/t2cn';
import { calculateAnnualFortune } from './annual-fortune.js';

// Preserve the trigram name and normalize the variant used in Liu Ren charts.
const chartTerms = [['乾', '乾'], ['尅', '克']];
const toSimplified = ConverterFactory([chartTerms, ...Locale.to.cn[0]]);
const el = (id) => document.getElementById(id);
const form = el('chart-form');
const fields = el('fields');
const dateParts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
}).formatToParts().map(({ type, value }) => [type, value]));

function clock(dateLabel = '日期', timeLabel = '时间') {
  return `
  <label>历法<select name="calendar"><option value="solar">公历</option><option value="lunar">农历</option></select></label>
  <div class="row" data-solar><label>${dateLabel}<input type="date" name="date" required
    min="1600-01-01" max="2200-12-31" value="${dateParts.year}-${dateParts.month}-${dateParts.day}"></label></div>
  <div data-lunar hidden><div class="row">
    <label>年<input name="year" type="number" min="1600" max="2200" value="${dateParts.year}" required></label>
    <label>月<input name="month" type="number" min="1" max="12" value="1" required></label>
    <label>日<input name="day" type="number" min="1" max="30" value="1" required></label>
  </div><label class="check"><input name="leap" type="checkbox">闰月</label></div>
  <label>${timeLabel}（北京时间）<input name="time" type="time" value="${dateParts.hour}:${dateParts.minute}" required></label>`;
}
const gender = '<label>性别<select name="gender"><option value="male">男</option><option value="female">女</option></select></label>';
const yaos = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'];
const lineSelect = (label, index) => `<label>${label}<select name="line${index}">
  <option value="7">少阳 · 7</option><option value="8">少阴 · 8</option>
  <option value="9">老阳 · 9</option><option value="6">老阴 · 6</option></select></label>`;

function dateInput(input) {
  const [hour, minute] = input.get('time').split(':').map(Number);
  if (input.get('calendar') === 'lunar') {
    const year = Number(input.get('year'));
    const month = Number(input.get('month')) * (input.has('leap') ? -1 : 1);
    const day = Number(input.get('day'));
    try {
      const solar = Lunar.fromYmdHms(year, month, day, hour, minute, 0).getSolar();
      return { year: solar.getYear(), month: solar.getMonth(), day: solar.getDay(), hour, minute };
    } catch {
      throw new Error('农历日期无效，请检查日期以及该月是否为闰月。');
    }
  }
  const [year, month, day] = input.get('date').split('-').map(Number);
  return { year, month, day, hour, minute };
}

const modes = {
  bazi: { label: '八字', fields: clock() + gender, run: f => calculateBazi({ ...dateInput(f), gender: f.get('gender') }) },
  annual: {
    label: '流年运势',
    resultTitle: '流年报告',
    submit: '生成流年报告',
    fields: clock('出生日期', '出生时间') + gender + `
      <label>目标流年（立春换年）<input type="number" name="targetYear" min="1600" max="2200"
        value="${Math.min(2200, Number(dateParts.year) + 1)}" required></label>`,
    run: f => calculateAnnualFortune({ ...dateInput(f), gender: f.get('gender') }, Number(f.get('targetYear'))),
  },
  ziwei: { label: '紫微斗数', fields: clock() + gender, run: f => calculateZiwei({ ...dateInput(f), gender: f.get('gender') }) },
  liuyao: {
    label: '六爻',
    fields: clock() + `<fieldset><legend>从初爻排到上爻</legend><div class="row lines">${yaos.map(lineSelect).join('')}</div></fieldset>`,
    run: f => calculateLiuyao({ ...dateInput(f), yaoValues: yaos.map((_, i) => Number(f.get(`line${i}`))) }),
  },
  meihua: {
    label: '梅花易数',
    fields: `<label>起卦方式<select name="method"><option value="time">时间起卦</option><option value="number">数字起卦</option></select></label>
      <div data-time class="subfields">${clock()}</div>
      <div data-number class="row" hidden>
        <label>上卦数<input type="number" name="upper" min="1" max="999999999" value="1" required></label>
        <label>下卦数<input type="number" name="lower" min="1" max="999999999" value="2" required></label>
        <label>动爻数<input type="number" name="moving" min="1" max="999999999" value="3" required></label>
      </div>`,
    run: f => f.get('method') === 'time' ? calculateMeihua({ method: 'time', ...dateInput(f) }) : calculateMeihua({
      method: 'number', upperNumber: Number(f.get('upper')), lowerNumber: Number(f.get('lower')), yaoNumber: Number(f.get('moving')),
    }),
  },
  daliuren: {
    label: '大六壬',
    fields: clock() + `<label>贵人法<select name="guiren">
      <option value="0">口诀一</option><option value="1">口诀二</option></select></label>`,
    run: f => {
      const { year, month, day, hour, minute } = dateInput(f);
      const lunar = Solar.fromYmdHms(year, month, day, hour, minute, 0).getLunar();
      const dateChart = lunar.getEightChar();
      return calculateDaliuren({
        jieqi: lunar.getPrevJieQi().getName(),
        lunarMonth: Math.abs(lunar.getMonth()),
        dayGanZhi: dateChart.getDay(),
        hourGanZhi: dateChart.getTime(),
        guirenMethod: Number(f.get('guiren')),
      });
    },
  },
  qimen: {
    label: '奇门遁甲',
    fields: clock() + `<div class="row">
      <label>盘种<select name="panType"><option>时盘</option><option>日盘</option><option>月盘</option><option>年盘</option></select></label>
      <label>盘式<select name="panStyle"><option>转盘</option><option>飞盘</option></select></label>
      <label>排局法<select name="zhiRunMethod"><option value="chaibu">拆补</option><option value="maoshan">茅山</option></select></label>
    </div>`,
    run: f => calculateQimen({
      ...dateInput(f), panType: f.get('panType'), panStyle: f.get('panStyle'), zhiRunMethod: f.get('zhiRunMethod'),
    }),
  },
};

function syncFields() {
  const method = form.elements.method?.value;
  const lunar = form.elements.calendar?.value === 'lunar';
  for (const [selector, visible] of [
    ['[data-time]', method !== 'number'], ['[data-number]', method === 'number'],
    ['[data-solar]', !lunar], ['[data-lunar]', lunar],
  ]) {
    const group = fields.querySelector(selector);
    if (group) group.hidden = !visible;
  }
  fields.querySelectorAll('input,select').forEach(input => { input.disabled = Boolean(input.closest('[hidden]')); });
}

const savedFields = {};
const sharesBirthFields = key => key === 'bazi' || key === 'annual';
let birthFields = [];
let mode;
let output = '';
let generation = 0;

function selectMode(next) {
  if (mode === next) return;
  if (mode) {
    savedFields[mode] = Array.from(fields.querySelectorAll('input,select'), input =>
      [input.name, input.type === 'checkbox' ? input.checked : input.value]);
    if (sharesBirthFields(mode)) birthFields = savedFields[mode].filter(([name]) => name !== 'targetYear');
  }
  mode = next;
  const config = modes[mode];
  el('mode-title').textContent = config.label;
  el('result-title').textContent = config.resultTitle ?? '盘面';
  el('generate').textContent = config.submit ?? '生成排盘';
  fields.innerHTML = config.fields;
  const values = new Map(savedFields[mode]);
  if (sharesBirthFields(mode)) {
    for (const [name, value] of birthFields) values.set(name, value);
  }
  for (const [name, value] of values) {
    const input = form.elements.namedItem(name);
    if (input.type === 'checkbox') input.checked = value;
    else input.value = value;
  }
  for (const button of el('modes').children) button.setAttribute('aria-pressed', String(button.value === mode));
  syncFields();
  resetResult();
}

function resetResult() {
  generation += 1;
  output = '';
  el('error').hidden = true;
  el('chart').hidden = true;
  el('chart').textContent = '';
  el('copy').disabled = true;
  el('download').disabled = true;
  el('status').textContent = mode === 'annual' ? '待生成报告' : '待排盘';
}

for (const [key, { label }] of Object.entries(modes)) {
  const button = document.createElement('button');
  button.type = 'button';
  button.value = key;
  button.textContent = label;
  button.addEventListener('click', () => selectMode(key));
  el('modes').append(button);
}

form.addEventListener('input', () => {
  syncFields();
  resetResult();
});
form.addEventListener('submit', async event => {
  event.preventDefault();
  resetResult();
  const runId = generation;
  el('status').textContent = mode === 'annual' ? '正在生成报告…' : '正在排盘…';
  try {
    const result = await modes[mode].run(new FormData(form));
    if (generation !== runId) return;
    output = toSimplified(result.text.trim());
    el('chart').textContent = output;
    el('chart').hidden = false;
    el('copy').disabled = false;
    el('download').disabled = false;
    el('status').textContent = modes[mode].label;
  } catch (error) {
    if (generation !== runId) return;
    el('error').textContent = toSimplified(error.message || '排盘失败，请检查输入。');
    el('error').hidden = false;
    el('status').textContent = mode === 'annual' ? '未生成报告' : '未生成盘面';
  }
});
el('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(output);
    el('status').textContent = '已复制结果';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(el('chart'));
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    el('status').textContent = '已选中结果';
  }
});
el('download').addEventListener('click', () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([output + '\n'], { type: 'text/plain;charset=utf-8' }));
  const year = mode === 'annual' ? `${form.elements.targetYear.value}年` : '';
  link.download = `${year}${modes[mode].label}.txt`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});

selectMode(new URLSearchParams(location.search).get('mode') === 'annual' ? 'annual' : 'bazi');
