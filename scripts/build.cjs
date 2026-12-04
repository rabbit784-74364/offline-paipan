const { spawnSync } = require('node:child_process');
const { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');
const upstream = require('../upstream.json');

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

  const zhenyiOut = path.join(output, 'zhenyi');
  cpSync(path.join(zhenyi, 'public'), zhenyiOut, { recursive: true });
  cpSync(path.join(zhenyi, 'licenses'), path.join(zhenyiOut, 'licenses'), { recursive: true });
  cpSync(path.join(zhenyi, 'LICENSE'), path.join(zhenyiOut, 'licenses', 'Zhenyi-MIT.txt'));
  cpSync(path.join(zhenyi, 'THIRD_PARTY_NOTICES.md'), path.join(zhenyiOut, 'licenses', 'THIRD_PARTY_NOTICES.md'));
  for (const page of ['index.html', 'result.html']) {
    const file = path.join(zhenyiOut, page);
    const html = readFileSync(file, 'utf8')
      .replace(/^@import url\("https:\/\/fonts\.googleapis\.com\/[^"\n]+"\);\r?\n/gm, '')
      .replace('<script src="./assets/zhenyi-config.js"></script>',
        '<script src="./browser-api.js"></script>\n<script src="./assets/zhenyi-config.js"></script>\n' +
        '<script src="./workbench-link.js" defer></script>');
    writeFileSync(file, html);
  }
  cpSync(path.join(root, 'web', 'zhenyi-back.js'), path.join(zhenyiOut, 'workbench-link.js'));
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
