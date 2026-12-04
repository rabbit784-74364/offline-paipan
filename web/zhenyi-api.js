import { computePaipan } from '../repos/Zhenyi-bazi/src/api.ts';
import { BlindJudgmentEngine } from '../repos/Zhenyi-bazi/src/core/judgment/BlindJudgmentEngine.ts';
import { LocalChartAdapter } from '../repos/Zhenyi-bazi/src/core/LocalChartAdapter.ts';

function flowMonths(input) {
  const year = Number(input?.year);
  const stem = String(input?.day_stem ?? input?.dayStem ?? '').trim();
  if (!Number.isInteger(year) || year < 1600 || year > 2200) throw new Error('流年年份应在 1600–2200 之间');
  if (stem.length !== 1 || !'甲乙丙丁戊己庚辛壬癸'.includes(stem)) throw new Error('缺少有效日主天干');
  return { ok: true, data: { year, months: new LocalChartAdapter().buildFlowMonths(year, stem) } };
}

function judgment(input) {
  const chart = input?.chart ?? input?.data ?? input;
  if (!chart?.bazi) throw new Error('缺少有效命盘数据');
  const time = input?.now ?? input?.at;
  const options = time ? { now: new Date(time).toISOString() } : {};
  return { ok: true, data: new BlindJudgmentEngine().analyze(chart, options) };
}

const routes = new Map([
  ['api/paipan', computePaipan],
  ['api.php', computePaipan],
  ['api/liuyue', flowMonths],
  ['api/judgment', judgment],
]);

const nativeFetch = window.fetch.bind(window);
const base = new URL('./', location.href);

// The original pages use relative JSON endpoints. Keep that interface in the browser.
window.fetch = async (resource, options) => {
  if (typeof resource !== 'string') return nativeFetch(resource, options);
  const url = new URL(resource, base);
  const route = url.origin === base.origin && url.pathname.startsWith(base.pathname)
    ? routes.get(url.pathname.slice(base.pathname.length))
    : undefined;
  if (!route) return nativeFetch(resource, options);

  try {
    if (options?.method !== 'POST') return Response.json({ ok: false, message: '仅支持 POST 请求' }, { status: 405 });
    const result = route(JSON.parse(options.body));
    return Response.json(result, { status: result.ok ? 200 : 422 });
  } catch (error) {
    return Response.json({ ok: false, message: error.message }, { status: 422 });
  }
};
