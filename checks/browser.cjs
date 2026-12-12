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
  p.on('pageerror', (e) => {
    errors.push(String(e));
    console.warn(e.message);
  });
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
  const jump = async (t) => {
    await p.evaluate((t) => (document.getElementById('film').currentTime = t), t);
    await p.waitForTimeout(370);
  };
  await jump(5.4);
  await see('signal');
  await jump(37.69);
  await see('whale');
  await jump(51.18);
  await see('face');
  await click('pause');
  assert.ok(await p.locator('#film').evaluate((v) => v.paused));
  await jump(61.9);
  await click('pause');
  await see('opening');
  await wait('walk');
  await see('world');
  const walkStart = await p.locator('#walk').boundingBox();
  const lamp = p.locator('#instrument button');
  await p.keyboard.press('1');
  await p.locator('#tip').filter({ hasText: /Whale/ }).waitFor();
  await p.keyboard.press('4');
  await p
    .locator('#tip')
    .filter({ hasText: /63 nights/ })
    .waitFor();
  await see('interrupted');
  await p
    .locator('#tip')
    .filter({ hasText: /note you missed.*4/ })
    .waitFor();
  await p
    .locator('#tip')
    .filter({ hasText: /whale added/ })
    .waitFor();
  await lamp.first().click();
  await p.waitForTimeout(320);
  await lamp.nth(2).click();
  await p.waitForTimeout(260);
  await p.keyboard.press('2');
  await see('melody');
  await p.locator('#tip').filter({ hasText: /Whale/ }).waitFor();
  await see('answer');
  await p
    .locator('#tip')
    .filter({ hasText: /whale added/ })
    .waitFor();
  const walkEnd = await p.locator('#walk').boundingBox();
  assert.ok(
    Math.abs(walkEnd.x - walkStart.x) < 1 && Math.abs(walkEnd.width - walkStart.width) < 1,
    'Walk target moved during a reply',
  );
  await click('music');
  assert.equal(await p.locator('#music').getAttribute('aria-pressed'), 'false');
  await click('walk');
  await p.waitForTimeout(2620);
  await see('path');
  await wait('write');
  await see('arrival');
  await click('write');
  await wait('word');
  assert.match(await p.locator('#composition').textContent(), /Melody\s+·\s+1.*3.*2$/);
  const replyNote = (await p.locator('#duet').textContent()).slice(-1);
  await click('duet');
  assert.equal((await p.locator('#composition').textContent()).at(-1), replyNote);
  await click('undo');
  await p.locator('#keys button').nth(6).click();
  assert.match(await p.locator('#composition').textContent(), /1.*3.*2.*7/);
  await click('undo');
  await click('hear');
  assert.equal(await p.locator('#music').getAttribute('aria-pressed'), 'true');
  await click('hear');
  await click('clear');
  assert.equal(await p.locator('#undo').isDisabled(), true);
  await p.keyboard.press('Escape');
  await click('write');
  await wait('word');
  assert.match(await p.locator('#composition').textContent(), /1.*3.*2/);
  await p.locator('#word').fill('Astra');
  await p.locator('#word').press('Enter');
  await wait('copy');
  const savedHash = new URL(p.url()).hash;
  assert.match(savedHash, /^#sky=Astra&notes=021&beat=\d+\.\d+$/);
  await see('sender');
  await download('camera', 'postcard.png');
  assert.ok((await p.locator('#studio').getAttribute('href')).endsWith(savedHash));
  await click('flight');
  await p.waitForTimeout(4310);
  await see('flight');
  await p.keyboard.press('2');
  await p
    .locator('#tip')
    .filter({ hasText: /Whale 2.*Your note 3/ })
    .waitFor();
  await p.waitForTimeout(1700);
  await see('second-whale');
  await click('pod');
  await p
    .locator('#tip')
    .filter({ hasText: /Whale 3.*Your note 2/ })
    .waitFor();
  assert.ok(await p.locator('#skyLabel').isHidden());
  assert.match(await p.locator('#sea').getAttribute('aria-label'), /Above the bay/);
  await p.keyboard.press('5');
  await p
    .locator('#tip')
    .filter({ hasText: /Whale 5.*Your note 3/ })
    .waitFor();
  await p.waitForTimeout(2400);
  await see('fifth-whale');
  await p.keyboard.press('j');
  await p.keyboard.press('w');
  await p.keyboard.press('a');
  await p.keyboard.press('r');
  await p.locator('#tip').filter({ hasText: /Steer/ }).waitFor();
  assert.equal(await p.locator('#flight').textContent(), 'Land');
  await click('flight');
  await wait('copy');
  assert.match(await p.locator('#sea').getAttribute('aria-label'), /Astra/);
  await p.setViewportSize({ width: 375, height: 812 });
  await p.reload();
  await wait('copy');
  await see('recipient');
  assert.match(await p.locator('#skyLabel').textContent(), /Astra/);
  await click('title');
  await p.waitForTimeout(420);
  await see('mobile');
  await click('play');
  await jump(5.4);
  await see('mobile-signal');
  await jump(38);
  await see('mobile-whale');
  await jump(51.12);
  await see('mobile-face');
  await click('skip');
  await wait('walk');
  await see('mobile-world');
  await lamp.nth(3).click();
  await p
    .locator('#tip')
    .filter({ hasText: /whale added/ })
    .waitFor();
  await see('mobile-answer');
  await wait('ascend');
  await p
    .locator('#tip')
    .filter({ hasText: /Play 1 back/ })
    .waitFor();
  await lamp.first().click();
  await p
    .locator('#tip')
    .filter({ hasText: /light goes out/ })
    .waitFor();
  await see('light-out');
  await p
    .locator('#tip')
    .filter({ hasText: /Three voices/ })
    .waitFor();
  await p
    .locator('#tip')
    .filter({ hasText: /came for the light/ })
    .waitFor();
  assert.match(await p.locator('#studio').getAttribute('href'), /^studio\.html#notes=30&beat=\d+$/);
  await see('chorus');
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [568, 320],
    [667, 375],
    [740, 360],
    [844, 390],
    [1056, 600],
    [1280, 800],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(340);
    if (width === 667 || width === 1056) await see('wide' + width);
    const bounds = await p.locator('#trail').boundingBox();
    assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width, 'Travel bar at ' + width);
    const obscured = await lamp.evaluateAll((keys) =>
      keys
        .filter((key) => {
          const { x, y, width, height } = key.firstChild.getBoundingClientRect();
          return !width || !key.contains(document.elementFromPoint(x + width / 2, y + height / 2));
        })
        .map((b) => b.textContent),
    );
    assert.deepEqual(obscured, [], 'Occluded lamp at ' + width + ' x ' + height + ' ' + obscured);
  }
  await p.mouse.move(118, 143);
  await p.mouse.down();
  await p.mouse.move(146, 143);
  await p.mouse.up();
  await p.keyboard.press('3');
  await p
    .locator('#tip')
    .filter({ hasText: /You.*3/ })
    .waitFor();
  // Leave the instrument while the walking hint is still visible.
  await click('title');
  await p.setViewportSize({ width: 390, height: 844 });
  await click('explore');
  await wait('walk');
  await p.mouse.click(24, 543, { button: 'right' });
  await p.waitForTimeout(190);
  assert.equal(await p.locator('#return').isVisible(), false);
  assert.equal(await lamp.first().isVisible(), true);
  await p.mouse.click(24, 543);
  await wait('return');
  const checkOverlay = async (width, height, atTree) => {
    await p.setViewportSize({ width, height });
    const collided = await p.evaluate(() => {
      const controls = ['return', 'trail', 'tip', 'message', 'mast']
        .map((id) => document.getElementById(id))
        .filter(
          (el) =>
            el.checkVisibility({ visibilityProperty: true }) && el.getBoundingClientRect().width,
        );
      return controls.flatMap((a, i) =>
        controls
          .slice(i + 1)
          .filter((b) => {
            const l = a.getBoundingClientRect(),
              r = b.getBoundingClientRect();
            return l.left < r.right && l.right > r.left && l.bottom > r.top && l.top < r.bottom;
          })
          .map((b) => a.id + ' + ' + b.id),
      );
    });
    assert.deepEqual(collided, [], 'Controls collide at ' + width + ' x ' + height);
    if (!atTree && width === 390) await see('walk-help');
  };
  const mobileSizes = [
    [320, 224],
    [375, 225],
    [390, 844],
    [320, 568],
    [568, 320],
    [667, 375],
    [844, 390],
  ];
  for (const [w, h] of mobileSizes) await checkOverlay(w, h, false);
  await p.evaluate(() => {
    location.hash = '#sky=FARE%20THEE%20WELL&notes=1234';
  });
  await wait('copy');
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForTimeout(490);
  await see('long');
  for (const [w, h] of mobileSizes) await checkOverlay(w, h, true);
  await click('write');
  await wait('word');
  for (const [width, height] of mobileSizes) {
    await p.setViewportSize({ width, height });
    const visible = await p.evaluate(() => {
      const a = document.querySelector('#letter .primary').getBoundingClientRect(),
        b = document.querySelector('#panel').getBoundingClientRect();
      return a.top >= b.top && a.bottom <= b.bottom && a.left >= 0 && a.right <= innerWidth;
    });
    await p.waitForTimeout(230);
    await see('sky-' + width);
    assert.ok(visible, 'Sky editor clipped at ' + width + ' x ' + height);
  }
  await p.keyboard.press('Escape');
  await p.evaluate(() => {
    location.hash = '#sky=ROSE&notes=203';
  });
  await p.locator('#skyLabel').filter({ hasText: /ROSE/ }).waitFor();
  assert.ok((await p.locator('#studio').getAttribute('href')).endsWith('#sky=ROSE&notes=203'));
  await click('title');
  await p.setViewportSize({ width: 320, height: 568 });
  await p.waitForTimeout(540);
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
  await ctx.close();
  const simple = await browser.newPage();
  await simple.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.startsWith('webgl') ? null : original.call(this, type, ...args);
    };
  });
  await simple.goto(base);
  await simple.locator('#play').click();
  await simple.waitForFunction(() => document.querySelector('#film').currentTime > 0.13);
  assert.equal(await simple.locator('#film').evaluate((v) => v.textTracks[0].mode), 'showing');
  assert.equal(await simple.locator('#skip').isVisible(), false);
  await simple.setViewportSize({ width: 390, height: 844 });
  await simple.waitForTimeout(250);
  const video = await simple.locator('#film').boundingBox();
  const controls = await simple.locator('#filmControls').boundingBox();
  assert.ok(video.y + video.height <= controls.y, 'Fallback captions covered by controls');
  await simple.close();
  const coast = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const shot = async (name) =>
    coast.screenshot({ path: 'work/browser-check/' + name + '.jpg', quality: 92 });
  const press = async (selector) => coast.locator(selector).tap();
  coast.on('pageerror', (e) => errors.push(String(e)));
  await coast.goto(base);
  await press('#explore');
  await coast.waitForSelector('#walk');
  await coast.evaluate(() => {
    for (const b of document.querySelectorAll('#instrument button')) b.click();
  });
  assert.match(
    await coast
      .locator('#tip')
      .evaluate(
        (el) =>
          new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(() => r(el.textContent))),
          ),
      ),
    /1.*2.*3.*4/,
  );
  await coast
    .locator('#tip')
    .filter({ hasText: /whale added/ })
    .waitFor();
  await coast.waitForSelector('#ascend');
  await press('#ascend');
  await coast.waitForSelector('#signal');
  await shot('tower');
  await press('#signal');
  await coast.waitForTimeout(625);
  await shot('send');
  await coast.setViewportSize({ width: 844, height: 390 });
  await coast.waitForTimeout(560);
  await shot('tower-landscape');
  await coast.setViewportSize({ width: 1280, height: 800 });
  await coast.waitForTimeout(670);
  await shot('gallery');
  await coast.mouse.move(1033, 180);
  await coast.mouse.down();
  await coast.mouse.move(96, 698, { steps: 8 });
  await coast.mouse.up();
  await coast.waitForTimeout(185);
  await shot('gallery-turn');
  await coast.setViewportSize({ width: 320, height: 568 });
  await coast.waitForTimeout(510);
  await shot('tiny-tower');
  await coast.keyboard.press('8');
  await coast.keyboard.press('3');
  await coast.keyboard.press('6');
  await coast
    .locator('#tip')
    .filter({ hasText: /You.*8.*3.*6/ })
    .waitFor();
  await press('#signal');
  await coast
    .locator('#tip')
    .filter({ hasText: /Beacon.*6/ })
    .waitFor();
  await press('#flight');
  await coast.waitForSelector('#steer');
  await coast
    .locator('#tip')
    .filter({ hasText: /compass/ })
    .waitFor();
  await shot('compass');
  const joy = await coast.locator('#steer').boundingBox();
  await coast.mouse.move(joy.x + joy.width * 0.5, joy.y + joy.height * 0.5);
  await coast.mouse.down();
  await coast.mouse.move(joy.x + joy.width * 0.83, joy.y + joy.height * 0.18, { steps: 6 });
  await coast.waitForTimeout(720);
  await shot('steering');
  await coast.mouse.up();
  await press('#pod');
  await coast
    .locator('#tip')
    .filter({ hasText: /Whale 2.*Your note 3/ })
    .waitFor();
  await press('#flight');
  await coast.waitForSelector('#walk');
  await coast.emulateMedia({ reducedMotion: 'reduce' });
  await press('#studio');
  await coast.waitForSelector('#choose:enabled');
  assert.match(new URL(coast.url()).hash, /^#notes=725/);
  await press('nav a[aria-label="Return to your melody"]');
  await coast.waitForSelector('#walk');
  assert.equal(await coast.locator('#skyLabel').textContent(), '');
  assert.match(await coast.locator('#walk').textContent(), /ring/);
  await press('#walk');
  await coast.waitForSelector('#write', { timeout: 2500 });
  await press('#write');
  await coast.waitForSelector('#word');
  await coast.locator('#word').fill('Across');
  if (await coast.locator('#duet').isVisible()) await press('#duet');
  await coast.locator('#word').press('Enter');
  await coast.waitForSelector('#copy');
  assert.match(new URL(coast.url()).hash, /^#sky=Across&notes=725/);
  const skyBefore = new URL(coast.url()).hash;
  await press('#return');
  await coast.waitForSelector('#walk');
  for (const [width, height] of [
    [390, 844],
    [1366, 816],
    [390, 844],
  ]) {
    await coast.setViewportSize({ width, height });
    await coast.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
        ),
    );
    assert.equal(await coast.locator('header').count(), 1);
    const bar = await coast.locator('#trail').boundingBox();
    assert.ok(bar && bar.y + bar.height <= height && bar.x >= 0 && bar.x + bar.width <= width);
    assert.equal(new URL(coast.url()).hash, skyBefore);
    await shot('return-' + width);
  }
  await press('#walk');
  await coast.waitForSelector('#copy');
  assert.equal(new URL(coast.url()).hash, skyBefore);
  await press('#write');
  assert.equal(await coast.locator('#word').inputValue(), 'Across');
  await coast.keyboard.press('Escape');
  await press('#return');
  await coast.waitForSelector('#walk');
  await coast.keyboard.press('2');
  await coast
    .locator('#tip')
    .filter({ hasText: /You.*2/ })
    .waitFor();
  assert.equal(await coast.locator('#message').textContent(), '');
  assert.match(await coast.locator('#skyLabel').textContent(), /keys 2\./);
  await coast.close();
  assert.deepEqual(errors, []);
  for (const condition of ['delay', 'module', 'film']) {
    const trial = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    let release;
    const gate = new Promise((r) => (release = r));
    await trial.route(condition === 'film' ? '**/film.mp4' : '**/world/three.js', async (route) => {
      if (condition === 'delay') {
        await gate;
        await route.continue();
      } else await route.abort();
    });
    await trial.goto(base, { waitUntil: 'domcontentloaded' });
    await trial.waitForSelector('#play');
    if (condition === 'film') {
      await trial.waitForFunction(() => document.getElementById('play').disabled);
      assert.match(await trial.locator('#loading').innerText(), /Film unavailable/);
    } else {
      await trial.locator('#play').tap();
      if (condition === 'delay') {
        await trial.waitForTimeout(500);
        assert.match(await trial.locator('#loading').innerText(), /Opening/);
        release();
      }
      await trial.waitForFunction(() => document.getElementById('film').currentTime > 0.1);
      if (condition === 'module')
        assert.ok(await trial.locator('#film').evaluate((f) => f.controls));
    }
    await trial.close();
  }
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
        // Keep system media keys out of this headless test browser.
        ...(process.platform === 'darwin'
          ? ['--use-angle=metal', '--disable-features=HardwareMediaKeyHandling']
          : []),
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
