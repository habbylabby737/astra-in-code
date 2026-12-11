// Render the same live world as a sequence with explicit frame times.
// Usage: node src/vista/record.cjs. Needs Playwright and local Chrome.
const fs = require('node:fs'),
  path = require('node:path'),
  http = require('node:http');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '../../site'),
  test = process.argv.includes('--boards'),
  dest = path.resolve(__dirname, test ? '../../work/v3' : '../../work/journey');
const server = http.createServer((req, res) => {
  const name = req.url.split('?')[0];
  if (name === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<canvas></canvas>');
    return;
  }
  const file = path.resolve(root, '.' + name);
  if (!file.startsWith(root + path.sep) || !file.endsWith('.js') || !fs.existsSync(file)) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.writeHead(200, { 'Content-Type': 'text/javascript' });
  fs.createReadStream(file).pipe(res);
});
async function main() {
  fs.mkdirSync(dest, { recursive: true });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch({
    headless: true,
    channel: 'chrome',
    args: [
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--enable-gpu',
      process.platform === 'darwin' ? '--use-angle=metal' : '--use-angle=gl',
    ],
  });
  try {
    let p = await browser.newPage();
    let errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error' && !m.text().includes('404')) errors.push(m.text());
    });
    await p.goto('http://127.0.0.1:' + server.address().port + '/');
    await p.evaluate(async (test) => {
      const { world } = await import('/world/ocean.js'),
        { shot } = await import('/world/shot.js');
      const canvas = document.querySelector('canvas'),
        lens = world(canvas, true);
      lens.resize(test ? 928 : 1920, test ? 522 : 1080);
      window.picture = (k) => {
        shot(lens, k / 30);
        return canvas.toDataURL('image/jpeg', 0.977).split(',')[1];
      };
    }, test);
    const series = test
      ? process.argv.slice(3).map((n) => Math.round(Number(n) * 30))
      : Array.from({ length: 1890 }, (_, i) => i).filter((i) => i < 1335 || i >= 1629);
    for (let i of series) {
      if (!test && process.argv.includes('--resume') && fs.existsSync(path.join(dest, i + '.jpg')))
        continue;
      const jpg = await p.evaluate((k) => window.picture(k), i);
      if (!jpg || errors.length) throw Error(errors.join('\n').slice(0, 2000));
      fs.writeFileSync(path.join(dest, i + '.jpg'), Buffer.from(jpg, 'base64'));
      if (i % 30 === 0) console.log(i);
    }
  } finally {
    await browser.close();
  }
}
main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => server.close());
