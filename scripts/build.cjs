const { spawnSync } = require('node:child_process');
const { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');
const upstream = require('../upstream.json');
const { renderSpecialistPage } = require('./specialist-pages.cjs');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'docs');

function run(command, args, cwd = root) {
  const result = spawnSync(command, args, { cwd, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} exited with status ${result.status}`);
}

function prepare(name) {
  const { repo, ref } = upstream[name];
  const dir = path.join(root, 'repos', name);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
    run('git', ['init', '--quiet'], dir);
    run('git', ['fetch', '--depth', '1', `https://github.com/${repo}.git`, ref], dir);
    run('git', ['checkout', '--detach', ref], dir);
  }
  const head = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' });
  if (head.stdout?.trim() !== ref) throw new Error(`${name} must be checked out at ${ref}`);
  return dir;
}

function bundle(entry, outfile) {
  esbuild.buildSync({
    entryPoints: [path.join(root, entry)],
    outfile: path.join(output, outfile),
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: 'es2022',
    minify: true,
    legalComments: 'linked',
    define: { 'process.env.LOG_LEVEL': '"error"' },
  });
}

function build() {
  const mingpan = prepare('MingPan');
  const zhenyi = prepare('Zhenyi-bazi');
  if (!existsSync(path.join(mingpan, 'node_modules', 'iztro'))) {
    // npm supplies this entry point to scripts, avoiding Windows command-shell wrappers.
    run(process.execPath, [process.env.npm_execpath, 'ci', '--ignore-scripts', '--no-audit', '--no-fund'], mingpan);
  }

  mkdirSync(output, { recursive: true });
  cpSync(path.join(root, 'web', 'public'), output, { recursive: true });
  writeFileSync(path.join(output, '.nojekyll'), '');

  const zhenyiPublic = path.join(zhenyi, 'public');
  const zhenyiOut = path.join(output, 'zhenyi');
  // Remove files shipped by earlier builds so a publish from an existing checkout is clean.
  const removed = new Set([
    'robots.txt', 'sitemap.xml', 'workbench-link.js',
    'assets/deep-generated-art.png', 'assets/deep-generated-art.webp',
    'assets/deep-mobile-art.jpg', 'assets/deep-reference-art.png',
    'assets/favicon-optimized.ico', 'assets/favicon-optimized.png', 'assets/favicon.ico', 'assets/favicon.png',
    'assets/preview-engine.js', 'assets/preview-rules-v3.json', 'assets/zhenyi-config.js',
    'assets/zhenyi-ai-icon.jpg', 'assets/zhenyi-ai-soft.svg', 'assets/zhenyi-logo-black.png',
    'assets/zhenyi-logo-horizontal-black.png', 'assets/zhenyi-logo.jpg',
  ]);
  for (const file of removed) rmSync(path.join(zhenyiOut, file), { force: true });
  cpSync(zhenyiPublic, zhenyiOut, {
    recursive: true,
    filter: file => !removed.has(path.relative(zhenyiPublic, file).split(path.sep).join('/')),
  });
  cpSync(path.join(zhenyi, 'licenses'), path.join(zhenyiOut, 'licenses'), { recursive: true });
  cpSync(path.join(zhenyi, 'LICENSE'), path.join(zhenyiOut, 'licenses', 'Zhenyi-MIT.txt'));
  cpSync(path.join(zhenyi, 'THIRD_PARTY_NOTICES.md'), path.join(zhenyiOut, 'licenses', 'THIRD_PARTY_NOTICES.md'));
  for (const page of ['index.html', 'result.html']) {
    const html = readFileSync(path.join(zhenyiPublic, page), 'utf8');
    writeFileSync(path.join(zhenyiOut, page), renderSpecialistPage(html, page));
  }
  const manifest = JSON.parse(readFileSync(path.join(zhenyiPublic, 'manifest.webmanifest'), 'utf8'));
  Object.assign(manifest, {
    name: '专业八字 | 离线排盘工作台',
    short_name: '专业八字',
    id: './index.html',
    icons: [{ src: '../mark.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
  });
  writeFileSync(path.join(zhenyiOut, 'manifest.webmanifest'), `${JSON.stringify(manifest, null, 2)}\n`);
  cpSync(path.join(zhenyi, 'public', 'assets', 'tabler', 'hexagon-3d.svg'), path.join(output, 'mark.svg'));
  bundle('web/workbench.js', 'workbench.js');
  bundle('web/zhenyi-api.js', 'zhenyi/browser-api.js');

  const licenses = path.join(output, 'licenses');
  mkdirSync(licenses, { recursive: true });
  cpSync(path.join(mingpan, 'LICENSE'), path.join(licenses, 'MingPan-MIT.txt'));
  cpSync(path.join(root, 'licenses', 'Tabler-MIT.txt'), path.join(licenses, 'Tabler-MIT.txt'));
  const opencc = path.join(root, 'node_modules', 'opencc-js');
  cpSync(path.join(opencc, 'LICENSE'), path.join(licenses, 'OpenCC-js-LICENSE.txt'));
  cpSync(path.join(opencc, 'THIRD_PARTY_LICENSES.md'), path.join(licenses, 'OpenCC-js-THIRD-PARTY.md'));
  for (const dir of ['iztro', 'lunar-javascript', 'lunar-lite', 'lunar-typescript', 'dayjs', 'i18next', '@babel/runtime']) {
    const license = path.join(mingpan, 'node_modules', dir, 'LICENSE');
    if (existsSync(license)) cpSync(license, path.join(licenses, `${dir.replaceAll('/', '-').replace('@', '')}-LICENSE.txt`));
  }
}

build();
