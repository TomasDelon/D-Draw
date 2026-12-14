const assert = require('node:assert/strict');
const { chromium } = require('../sdk/node_modules/playwright');
const { createRevision, rebuildRevision } = require('../sdk/revision.cjs');
const { generateDiagram } = require('../sdk');
const frenet = 'frenet(2*cos(t),2*sin(t),t,0,2*pi,0).details()';
const plane = 'tangentPlane((x^2-y^2)/2,-2,2,-2,2,1,1,45,2)';

function verifyExports() {
  const sources = [
    [frenet, 'a428c6fddb6ec69760d52265c99bb69a9b4df170b1527f65a96a2829375f5dfd'],
    [plane, 'e2d33d1b892c957173f39843178b7273d648352d9de0238c64a8e15b287e5889']
  ];
  for (const [source, preChangeDigest] of sources) {
    const options = { format: 'interactive-svg' };
    const previous = createRevision(source, options);
    assert.equal(previous.manifest.artifact.sha256, preChangeDigest);
    const optedIn = createRevision(source + '.accessible()', options);
    assert.equal(rebuildRevision(optedIn.manifest).artifact, optedIn.artifact);
    for (const format of ['static-svg', 'animated-svg']) {
      const plain = generateDiagram(source, { format }).svg;
      assert.equal(generateDiagram(source + '.accessible()', { format }).svg, plain);
      assert.doesNotMatch(plain, /<script/);
      if (format === 'static-svg') assert.doesNotMatch(plain, /<(?:animate|set)\b/);
    }
  }
  assert.throws(() => generateDiagram('polar(cos(3*t)).accessible()', { format: 'interactive-svg' }));
  console.log('PASS revision bytes, opt-in scope, and script-free exports');
}

async function main() {
  verifyExports();
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ offline: true, hasTouch: true, viewport: { width: 720, height: 360 } });
    const load = async input => {
      const { svg } = generateDiagram(input + '.accessible()', { format: 'interactive-svg' });
      await page.goto('data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64'));
    };
    const snapshot = () => page.evaluate(() => document.documentElement.mathDiagram.snapshot());
    const key = value => page.keyboard.press(value);
    await load(frenet);
    await key('Tab');
    assert.equal(await page.locator(':focus').evaluate(el => el.localName), 'svg');
    const initial = await snapshot();
    await key('ArrowRight');
    const coarse = (await snapshot()).observations.parameter;
    assert.equal(coarse, Math.PI / 10);
    await key('Shift+ArrowRight');
    const fine = (await snapshot()).observations.parameter;
    assert.ok(Math.abs(fine - coarse - Math.PI / 100) < 1e-12);
    for (let i = 0; i < 21; i++) await key('ArrowRight');
    assert.equal((await snapshot()).observations.parameter, 2 * Math.PI);
    await key('Home');
    assert.deepEqual(await snapshot(), initial);
    console.log('PASS Frenet keyboard steps, bounds and reset');
    await load(plane);
    await key('Tab');
    const status = page.getByRole('status');
    assert.match(await status.textContent({ timeout: 1000 }), /u 1, v 1/);
    const authored = await snapshot();
    await key('ArrowLeft');
    await key('Shift+ArrowUp');
    const { u, v, point } = (await snapshot()).observations;
    assert.equal(u, 0.8);
    assert.equal(v, 1.02);
    assert.deepEqual(point, [u, v, (u * u - v * v) / 2]);
    assert.match(await status.textContent(), /u 0.8, v 1.02.*directional slope/i);
    await key('BracketRight');
    const angle = (await snapshot()).observations.direction;
    assert.ok(Math.abs(Math.atan2(angle[1], angle[0]) - 55 * Math.PI / 180) < 1e-12);
    await key('Shift+BracketLeft');
    const fineAngle = (await snapshot()).observations.direction;
    assert.ok(Math.abs(Math.atan2(fineAngle[1], fineAngle[0]) - 54 * Math.PI / 180) < 1e-12);
    await key('Home');
    assert.deepEqual(await snapshot(), authored);
    assert.match(await status.textContent(), /u 1, v 1/);
    console.log('PASS tangent-plane keyboard edits and live descriptions');
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {
      type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }]
    });
    const [x, y] = authored.handles.find(handle => handle.action === 'domain').at;
    await touch('touchStart', x, y - 18);
    await touch('touchMove', x + 120, y - 120);
    await touch('touchEnd');
    const corner = (await snapshot()).observations;
    assert.deepEqual([corner.u, corner.v], [2, 2]);
    assert.deepEqual(corner.boundary, ['uMax', 'vMax']);
    await page.getByRole('button', { name: 'Reset figure' }).tap();
    assert.deepEqual(await snapshot(), authored);
    await key('ArrowDown');
    await key('Tab');
    assert.equal(await page.getByRole('button', { name: 'Reset figure' }).evaluate(el => el === document.activeElement), true);
    await key('Enter');
    assert.deepEqual(await snapshot(), authored);

    await load(frenet);
    const [cx, cy] = initial.handles[0].at;
    await touch('touchStart', cx, cy - 21);
    await touch('touchMove', cx + 12, cy - 3);
    await touch('touchEnd');
    const dragged = (await snapshot()).observations;
    assert.ok(dragged.parameter > 0 && dragged.parameter <= 2 * Math.PI);
    assert.deepEqual(dragged.point, [2 * Math.cos(dragged.parameter), 2 * Math.sin(dragged.parameter), dragged.parameter]);
    console.log('PASS touch targets, geometric bounds and integrated reset');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await key('Home');
    await key('Space');
    await page.waitForFunction(() => document.documentElement.mathDiagram.snapshot().observations.parameter > 0.001, null, { timeout: 2000 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForFunction(() => /reduced motion/i.test(document.querySelector('[role=status]').textContent));
    const paused = await snapshot();
    await key('Space');
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.deepEqual(await snapshot(), paused);
    await key('ArrowLeft');
    assert.ok((await snapshot()).observations.parameter < paused.observations.parameter);
    await key('Home');
    assert.deepEqual(await snapshot(), initial);
    console.log('PASS reduced motion pauses playback and keeps manual editing available');
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
