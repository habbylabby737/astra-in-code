// Smoke-test the assembled Worker, or pass the public URL to run against Sites.
// The only test photo is the project's own local preview.
const fs = require('node:fs');
const http = require('node:http');
const { once } = require('node:events');
const { chromium } = require('playwright');
const { strict: assert } = require('node:assert');

async function exercise(browser, base) {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    acceptDownloads: true,
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(60000);
  const errors = [];
  p.on('pageerror', (e) => errors.push(String(e)));
  p.on('console', (m) => {
    if (m.type() === 'error' && /shader|webgl|Content Security Policy/i.test(m.text()))
      errors.push(m.text().slice(0, 400));
  });
  const see = async (name) =>
    p.screenshot({ path: 'work/browser-check/' + name + '.jpg', quality: 92 });
  const click = async (id) => p.locator('#' + id).click();
  const wait = async (id) => p.locator('#' + id).waitFor({ state: 'visible' });
  const download = async (id, name) => {
    const get = p.waitForEvent('download');
    await click(id);
    await (await get).saveAs('work/browser-check/' + name);
    assert.ok(fs.statSync('work/browser-check/' + name).size > 4096, name);
  };
  await p.goto(base);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(800);
  await see('front');
  await click('play');
  await p.waitForFunction(() => document.getElementById('film').currentTime > 0.1);
  await p.evaluate(() => (document.getElementById('film').currentTime = 10.3));
  await wait('rescue');
  await see('release');
  await p.waitForTimeout(3100);
  assert.ok(await p.locator('#film').evaluate((f) => f.paused));
  await click('rescue');
  await p.waitForSelector('#stage.open');
  await p.waitForTimeout(680);
  await see('opening');
  await wait('walk');
  await see('world');
  await p.waitForTimeout(1580);
  await see('guide');
  await click('music');
  assert.equal(await p.locator('#music').getAttribute('aria-pressed'), 'false');
  for (const key of ['1', '3', '5', '8']) await p.keyboard.press(key);
  await p.waitForTimeout(710);
  await see('butterflies');
  await click('walk');
  await p.waitForFunction(() => document.getElementById('walk').textContent === 'Return');
  await see('arrival');
  await click('write');
  await wait('word');
  await p.locator('#word').fill('Astra');
  await p.locator('#word').press('Enter');
  await wait('copy');
  assert.equal(new URL(p.url()).hash, '#sky=Astra&notes=0247');
  await see('sender');
  await download('camera', 'postcard.png');
  await p.keyboard.press('2');
  assert.match(await p.locator('#sea').getAttribute('aria-label'), /1, 3, 5, 8, 2/);
  assert.ok((await p.locator('#studio').getAttribute('href')).endsWith('#sky=Astra&notes=02471'));
  await click('flight');
  await p.waitForTimeout(3900);
  await see('flight');
  await click('flight');
  await p.setViewportSize({ width: 375, height: 812 });
  await p.reload();
  await wait('copy');
  await see('recipient');
  assert.match(await p.locator('#skyLabel').textContent(), /Astra/);
  await click('title');
  await p.setViewportSize({ width: 320, height: 568 });
  await see('small');
  await click('studio');
  await p.waitForSelector('#choose:enabled');
  await p.waitForTimeout(850);
  await see('portrait');
  // A landscape canvas that fills the initial viewport can trap a phone swipe.
  const assertReachable = async (name) => {
    for (const [width, height] of [
      [568, 320],
      [667, 375],
      [844, 390],
    ]) {
      await p.setViewportSize({ width, height });
      await p.evaluate(() => window.scrollTo(0, 0));
      const rect = await p.locator('#' + name).boundingBox();
      assert.ok(
        rect &&
          rect.x >= 0 &&
          rect.y >= 0 &&
          rect.x + rect.width <= width &&
          rect.y + rect.height <= height,
        name + ' unreachable at ' + width + ' by ' + height,
      );
    }
    await p.setViewportSize({ width: 320, height: 568 });
  };
  await assertReachable('choose');
  const outbound = [];
  p.on('request', (request) => {
    if (request.url().startsWith('blob:')) return;
    // A browser can request the static favicon after the page's load event.
    if (
      request.method() === 'GET' &&
      request.url() === new URL('/icon.png', base).href &&
      !request.postData()
    )
      return;
    outbound.push(request.method() + ' ' + new URL(request.url()).pathname);
  });
  await p.setInputFiles('#file', 'site/preview.jpg');
  await wait('picture');
  await assertReachable('picture');
  await p.locator('button[data-id="3"]').click();
  await p.locator('button[data-id="4"]').click();
  await p.waitForTimeout(1400);
  const canvas = await p.locator('#space').boundingBox();
  await p.mouse.move(canvas.x + canvas.width * 0.26, canvas.y + canvas.height * 0.51);
  await p.mouse.down();
  await p.mouse.move(canvas.x + canvas.width * 0.73, canvas.y + canvas.height * 0.43, {
    steps: 17,
  });
  await p.mouse.up();
  await download('picture', 'portrait.png');
  if (await p.isVisible('#create')) {
    await click('create');
    await p.locator('#dl').waitFor({ state: 'visible', timeout: 120000 });
    await download('dl', 'Starlight.mp4');
    await click('close');
    await p.waitForFunction(() => document.activeElement === document.querySelector('#save'));
    await assertReachable('save');
    await p.locator('button[data-id="2"]').click();
    assert.ok(await p.isVisible('#save'));
    await click('again');
    await wait('dl');
    await click('close');
  } else console.log('Video export unavailable in this browser.');
  await click('reset');
  await wait('choose');
  assert.deepEqual(outbound, []);
  assert.deepEqual(errors, []);
  console.log(
    'Handoff, movement, custom notes, recipient, flight, postcard, photo, reset and privacy passed.',
  );
}

(async () => {
  let base = process.argv[2],
    server,
    browser;
  try {
    fs.mkdirSync('work/browser-check', { recursive: true });
    if (!base) {
      const { default: worker } = await import('../dist/server/index.js');
      server = http.createServer(async (req, res) => {
        const response = await worker.fetch(
          new Request(new URL(req.url, base), { method: req.method, headers: req.headers }),
        );
        res.writeHead(response.status, Object.fromEntries(response.headers));
        res.end(Buffer.from(await response.arrayBuffer()));
      });
      server.listen(0, '127.0.0.1');
      await once(server, 'listening');
      base = 'http://127.0.0.1:' + server.address().port + '/';
    }
    browser = await chromium.launch({
      channel: 'chrome',
      headless: true,
      args: [
        '--enable-webgl',
        '--enable-gpu',
        ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
      ],
    });
    await exercise(browser, base);
  } finally {
    await browser?.close();
    server?.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
