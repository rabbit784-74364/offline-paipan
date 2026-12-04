const { load } = require('cheerio');

const workbench = '离线排盘工作台';
const specialist = '专业八字';
const mark = '../mark.svg';
const policy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

function simplifyResultScript(source) {
  return source
    .replace(/function renderDeepPreview\(d\)\{[\s\S]+?(?=\r?\nfunction eventDateText)/, '')
    .replace('renderDeepPreview(chartData);', '')
    .replace(/^\$\('deepLogin'\)\.onclick=[^;]+;/m, '')
    .replace(/\$\('(mobileIntroNav|pcAiIntro)'\)\?\.addEventListener\('click',\(\)=>switchTab\('deep'\)\);/g, '')
    .replaceAll(",'deep']", ']')
    .replace("$(`mobileIntroNav`)?.classList.toggle('active',mode==='deep');", '')
    .replace("history.length>1?history.back():location.href='./index.html'", "location.href='./index.html'")
    .replace(/async function boot\(\)\{[\s\S]+?(?=\r?\nboot\(\);)/, `function boot(){
  try{bundle=JSON.parse(sessionStorage.getItem('baziChartResult')||'null')}catch{bundle=null}
  if(bundle?.data)render();
  else $('empty').hidden=false;
}`)
    .replace("document.title='真一八字命盘｜排盘结果';", '')
    .replaceAll('./assets/zhenyi-logo-horizontal-black.png', mark)
    .replace('ctx.drawImage(logo,M,30,64,32)', 'ctx.drawImage(logo,M+12,29,42,42)')
    .replace('ZHENYI PAIPAN · www.zhenyi.org', workbench)
    .replace('专业排盘工具 · www.zhenyi.org', workbench)
    .replace('真一 · 八字排盘', specialist)
    .replace('`真一-${safe}', '`专业八字-${safe}')
    .replaceAll('真一盲派', '盲派');
}

function renderSpecialistPage(html, page) {
  const $ = load(html);
  const isResult = page === 'result.html';
  const title = `${isResult ? '八字命盘结果' : specialist} | ${workbench}`;

  $('title').text(title);
  $('meta[name="apple-mobile-web-app-title"]').attr('content', specialist);
  $('meta[name="description"]').attr('content', isResult
    ? '专业八字命盘结果，展示四柱、十神、藏干、纳音、神煞、大运、流年等信息。'
    : '支持公历、农历、四柱直排、真太阳时及大运流年的本地八字排盘工具。');
  $('meta[property^="og:"], meta[name^="twitter:"], meta[name="author"], meta[name="keywords"], link[rel="canonical"], script[type="application/ld+json"]').remove();
  $('link[rel="icon"], link[rel="apple-touch-icon"]').remove();
  $('meta[charset]').after(`<meta http-equiv="Content-Security-Policy" content="${policy}">`);
  $('head').append(`<link rel="icon" type="image/svg+xml" href="${mark}">`);

  $('img[src="./assets/zhenyi-logo-horizontal-black.png"]').attr({ src: mark, alt: '' });
  $('.pc-brand-copy strong, .mobile-brand strong, .topbar-brand b').text(specialist);
  $('.pc-brand-copy span').text(workbench);
  $('[data-site-home]').attr('href', '../index.html').text('返回排盘工作台');
  $('.pc-home-sidebar').attr('aria-label', '专业八字导航');
  $('.mobile-product-nav').attr('aria-label', '排盘导航');
  $('#mobileIntroNav, .free-badge').remove();
  $('head').append('<style>.mobile-product-nav{grid-template-columns:repeat(2,minmax(0,1fr))}</style>');

  const originalConfig = $('script[src="./assets/zhenyi-config.js"]');
  if (originalConfig.length !== 1) throw new Error(`Missing expected API insertion point in ${page}`);
  originalConfig.replaceWith('<script src="./browser-api.js"></script>');

  $('style').each((_, style) => {
    $(style).text($(style).text()
      .replace(/@import url\("https:\/\/fonts\.googleapis\.com\/[^"\n]+"\);\r?\n/g, '')
      .replace(/background-image:\s*url\('\.\/assets\/deep-[^']+'\)/g, 'background-image:none')
      .replace('content:"真一 · "', 'content:""'));
  });

  if (isResult) {
    $('[data-mode="deep"], #deepView, .pc-ai-rail, script[src="./assets/preview-engine.js"]').remove();
    $('#mobileHomeNav').attr('href', '../index.html').find('span').text('工作台');
    $('.judge-kicker span').first().text('命局结构判读');
    $('.sha-section h3').first().text('神煞解读');
    $('.sha-source').text('神煞属于辅助取象信息，需结合原局结构解读。');
    $('head').append('<style>.tabbar{grid-template-columns:repeat(4,minmax(0,1fr))}.pc-content-shell{grid-template-columns:minmax(0,1fr)}</style>');
  } else {
    $('.mobile-product-nav a:first-child').removeClass('active').attr('href', '../index.html').find('span').text('工作台');
    $('#mobilePaipanNav').removeClass('disabled').addClass('active').removeAttr('aria-disabled');
  }

  $('script:not([src])').each((_, element) => {
    let source = $(element).text().replace(/^const ZHENYI_SITE_URL=.*(?:\r?\n|$)/m, '');
    if (isResult && source.includes('function renderDeepPreview')) source = simplifyResultScript(source);
    if (!isResult) {
      source = source
        .replace("history.length>1?history.back():void 0", "location.href='../index.html'")
        .replace(/^const mobilePaipanNav=.*(?:\r?\n|$)/m, '');
    }
    $(element).text(source);
  });

  // Fail the build if a template update brings back external URLs or active navigation.
  const result = $.html();
  if (/https?:\/\/|ZHENYI_(?:SITE_URL|LOGIN_URL|CONFIG|PREVIEW_ENGINE)|www\.zhenyi|history\.back\(/i.test(result)) {
    throw new Error(`Unexpected external URL or upstream navigation in ${page}`);
  }
  if ($('base, meta[http-equiv="refresh" i], [srcset], [ping]').length) {
    throw new Error(`Unexpected navigation or resource attributes in ${page}`);
  }
  for (const link of $('a[href], area[href]')) {
    if (!/^(?:\.\.\/index\.html|\.\/index\.html|#[\w-]*)$/.test($(link).attr('href'))) {
      throw new Error(`Unexpected link in ${page}: ${$(link).attr('href')}`);
    }
  }
  for (const resource of $('link[href], [src], [action], [formaction]')) {
    const url = $(resource).attr('src') ?? $(resource).attr('href');
    if (!url || !/^(?:\.\.\/mark\.svg|\.\/[\w./-]+)$/.test(url)) {
      throw new Error(`Unexpected resource in ${page}: ${url}`);
    }
  }
  return result.replace(/^[ \t]+(?=\r?$)/gm, '');
}

module.exports = { renderSpecialistPage };
