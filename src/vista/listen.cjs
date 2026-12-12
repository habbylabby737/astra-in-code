// Record only the local world's stereo output. No microphone or screen capture.
const { chromium } = require('playwright');
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');

async function listen() {
  const port = Number(process.env.PORT || 8613);
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: [
      '--enable-webgl',
      '--enable-gpu',
      '--disable-features=HardwareMediaKeyHandling',
      process.platform === 'darwin' ? '--use-angle=metal' : '--use-angle=gl',
    ],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1366, height: 816 },
      reducedMotion: 'no-preference',
    });
    page.setDefaultTimeout(30000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => {
      const original = AudioNode.prototype.connect;
      AudioNode.prototype.connect = function (dest, ...args) {
        if (
          this instanceof DynamicsCompressorNode &&
          dest === this.context.destination &&
          !window.recording
        ) {
          const outlet = this.context.createMediaStreamDestination();
          original.call(this, outlet);
          const recorder = new MediaRecorder(outlet.stream);
          const chunks = [];
          recorder.ondataavailable = (e) => chunks.push(e.data);
          recorder.start();
          window.recording = async () => {
            const ended = new Promise((resolve) => (recorder.onstop = resolve));
            recorder.stop();
            await ended;
            const fr = new FileReader();
            const done = new Promise((resolve, reject) => {
              fr.onload = () => resolve(fr.result.split(',')[1]);
              fr.onerror = () => reject(fr.error);
            });
            fr.readAsDataURL(new Blob(chunks));
            return done;
          };
        }
        return original.call(this, dest, ...args);
      };
    });
    await page.goto('http://127.0.0.1:' + port + '/');
    const click = (id) => page.locator('#' + id).click();
    const hold = (ms) => page.waitForTimeout(ms);
    await click('explore');
    await page.locator('#instrument button').first().waitFor();
    await hold(970);
    for (const key of ['1', '2', '3']) {
      await page.keyboard.press(key);
      await hold(480);
    }
    await page
      .locator('#tip')
      .filter({ hasText: /Play 4 back/ })
      .waitFor();
    await page.keyboard.press('4');
    await page
      .locator('#tip')
      .filter({ hasText: /came for the light/ })
      .waitFor();
    await hold(4250);
    await click('walk');
    await page.locator('#write').waitFor();
    await hold(450);
    await click('write');
    await page.fill('#word', 'Stay');
    await page.press('#word', 'Enter');
    await hold(3300);
    await click('flight');
    await hold(3100);
    await click('pod');
    await hold(3150);
    const audio = await page.evaluate(() => window.recording());
    if (errors.length) throw new Error(errors.join('\n'));
    fs.mkdirSync(path.join(root, 'outputs'), { recursive: true });
    execFileSync(
      'ffmpeg',
      [
        '-v',
        'error',
        '-nostdin',
        '-y',
        '-i',
        'pipe:0',
        '-vn',
        '-map_metadata',
        '-1',
        '-b:a',
        '128k',
        path.join(root, 'outputs/Astra-Night-Watch.mp3'),
      ],
      { input: Buffer.from(audio, 'base64') },
    );
  } finally {
    await browser.close();
  }
}
listen().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
