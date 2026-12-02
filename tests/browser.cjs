const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const origin = process.env.SHOULDERFALL_URL || 'http://127.0.0.1:4173/';
const screenshots = path.resolve('screenshots');
const screenshotsToCapture = [
  ['1-play', 'play'], ['2-dash', 'dash'], ['3-start', 'start'], ['4-end', 'end'],
];

async function run() {
  fs.mkdirSync(screenshots, { recursive: true });
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_PATH || undefined,
  });
  const consoleErrors = [];
  const failedRequests = [];
  const externalRequests = [];
  try {
    for (const [filename, shot] of screenshotsToCapture) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
      page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
      page.on('pageerror', error => consoleErrors.push(error.message));
      page.on('requestfailed', request => failedRequests.push(`${request.url()} ${request.failure()?.errorText || ''}`));
      page.on('request', request => {
        const url = new URL(request.url());
        if (url.origin !== new URL(origin).origin) externalRequests.push(request.url());
      });
      page.on('response', response => { if (response.status() >= 400) failedRequests.push(`${response.status()} ${response.url()}`); });
      await page.goto(`${origin}?shot=${shot}&seed=1`, { waitUntil: 'networkidle' });
      await page.waitForFunction(() => Boolean(window.shoulderfall));
      await page.waitForTimeout(600);
      const state = await page.evaluate(() => window.shoulderfall.getState());
      assert.equal(state.mode, shot === 'start' ? 'menu' : shot === 'end' ? 'gameover' : 'playing');
      if (shot === 'play') {
        assert.equal(state.wave, 5);
        assert.ok(state.hostiles.some(enemy => enemy.type === 'gatebreaker'));
      }
      if (shot === 'dash') {
        assert.equal(state.wave, 8);
        assert.ok(state.hostiles.every(enemy => enemy.type !== 'gatebreaker' && enemy.type !== 'finalboss'));
      }
      if (shot === 'end') assert.equal(await page.locator('#final-score').innerText(), '012850');
      const output = path.join(screenshots, `${filename}.jpg`);
      await page.screenshot({ path: output, type: 'jpeg', quality: 72, animations: 'disabled' });
      const bytes = fs.readFileSync(output);
      assert.ok(bytes.length <= 256 * 1024, `${filename}.jpg is ${bytes.length} bytes`);
      process.stdout.write(`${filename}.jpg ${bytes.length} bytes sha256=${crypto.createHash('sha256').update(bytes).digest('hex')}\n`);
      await page.close();
    }

    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
    page.on('pageerror', error => consoleErrors.push(error.message));
    page.on('requestfailed', request => failedRequests.push(`${request.url()} ${request.failure()?.errorText || ''}`));
    page.on('request', request => { if (new URL(request.url()).origin !== new URL(origin).origin) externalRequests.push(request.url()); });
    await page.goto(origin, { waitUntil: 'networkidle' });
    await page.locator('#start-btn').click();
    await page.waitForFunction(() => window.shoulderfall.getState().mode === 'playing');

    const beforeMove = await page.evaluate(() => window.shoulderfall.getState());
    await page.keyboard.down('w');
    await page.waitForTimeout(350);
    await page.keyboard.up('w');
    const afterMove = await page.evaluate(() => window.shoulderfall.getState());
    assert.notEqual(afterMove.player.z, beforeMove.player.z, 'WASD moves Warden Ryn');

    for (const [slot, capacity] of [[0, Infinity], [1, 6], [2, 12]]) {
      await page.keyboard.press(String(slot + 1));
      await page.mouse.move(640, 360);
      const player = await page.evaluate(() => window.shoulderfall.getState().player);
      await page.evaluate(({ x, z }) => window.shoulderfall.spawn('walker', x, z), {
        x: player.x + player.aimX * 10,
        z: player.z + player.aimZ * 10,
      });
      const beforeShots = await page.evaluate(() => window.shoulderfall.getState());
      await page.mouse.down();
      await page.waitForTimeout(480);
      await page.mouse.up();
      const afterShots = await page.evaluate(() => window.shoulderfall.getState());
      assert.ok(afterShots.shots > beforeShots.shots, `weapon ${slot + 1} fires from mouse input`);
      if (Number.isFinite(capacity)) assert.ok(afterShots.ammo[slot] < beforeShots.ammo[slot], `weapon ${slot + 1} spends ammo`);
    }

    const archetypes = ['walker','runner','spitter','bloater','brute','gatebreaker','finalboss'];
    for (const type of archetypes) await page.evaluate(type => window.shoulderfall.spawn(type), type);
    const spawned = await page.evaluate(() => window.shoulderfall.getState());
    for (const type of archetypes) assert.ok(spawned.hostiles.some(enemy => enemy.type === type), `${type} spawns`);

    for (const wave of [5, 10]) {
      await page.evaluate(wave => window.shoulderfall.forceWave(wave), wave);
      const bossType = wave === 5 ? 'gatebreaker' : 'finalboss';
      for (const damage of [250, 250, 250]) {
        await page.evaluate(({ bossType, damage }) => window.shoulderfall.damage(bossType, damage), { bossType, damage });
        await page.waitForTimeout(80);
        const state = await page.evaluate(() => window.shoulderfall.getState());
        assert.ok(state.hostiles.filter(enemy => enemy.type === 'walker').length >= 5);
      }
    }

    for (let wave = 1; wave <= 10; wave += 1) {
      await page.evaluate(() => window.shoulderfall.killAll());
      if (wave < 10) await page.waitForFunction(expected => window.shoulderfall.getState().wave > expected, wave, { timeout: 5000 });
    }
    await page.waitForFunction(() => window.shoulderfall.getState().mode === 'victory', { timeout: 5000 });
    assert.equal(await page.locator('#end-title').innerText(), 'THE LINE HOLDS');

    await page.evaluate(() => { window.shoulderfall.restart(); window.shoulderfall.lose(); });
    assert.equal(await page.evaluate(() => window.shoulderfall.getState().mode), 'gameover');
    assert.equal(await page.evaluate(() => document.pointerLockElement), null);
    await page.locator('#redeploy-btn').click();
    assert.equal(await page.evaluate(() => window.shoulderfall.getState().mode), 'playing');

    assert.deepEqual(consoleErrors, []);
    assert.deepEqual(failedRequests, []);
    assert.deepEqual(externalRequests, []);
    process.stdout.write('browser: start, movement, weapon firing, enemy types, boss summons, wave-10 victory and redeploy passed; 0 console errors, failed or external requests\n');
    await page.close();
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
