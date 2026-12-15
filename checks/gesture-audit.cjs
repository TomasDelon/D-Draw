const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('../sdk/node_modules/playwright');
const sdk = require(path.resolve(process.argv[2]||'sdk'));

const frozen = process.argv[3] ? null : require('./gesture-fixtures.json');
const figures = path.resolve(process.argv[3]||'output/orbit','figures');
const close = (actual, expected, tolerance = 0.1) =>
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} vs ${expected}`);
const lab = '[data-lab]';
const mapPoint = `${lab} svg circle[r="4"][fill]:not([fill="none"])`;

function gestures(page, cdp) {
  const root = key => page.evaluate(key => document.documentElement.getAttribute(key), key);
  const screen = ([x, y]) => page.evaluate(([x, y]) => {
    const p = new DOMPoint(x, y).matrixTransform(document.documentElement.getScreenCTM());
    return [p.x, p.y];
  }, [x, y]);
  const settle = () => page.evaluate(() => new Promise(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const parts = selector => page.locator(selector).evaluateAll(nodes => nodes.map(n => n.outerHTML));
  const xy = async (selector, index = 0) => {
    const nodes = await page.locator(selector).evaluateAll(nodes => nodes.map(n =>
      ['cx', 'cy'].map(key => Number(n.getAttribute(key)))));
    assert.ok(nodes.at(index), `Missing marker ${selector} at ${index}`);
    return nodes.at(index);
  };
  const drag = async (from, to, { gesture, key, steps = 4 } = {}) => {
    const a = await screen(from);
    const b = await screen(to);
    const box = await root('viewBox');
    assert.ok(a.every((v, i) => v > 0 && v < Object.values(page.viewportSize())[i]),
      `Pointer origin offscreen: ${from} → ${a}`);
    const touch = cdp && !key;
    const send = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {
      type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 0 }]
    });
    if (!touch) await page.mouse.move(...a);
    if (key) await page.keyboard.down(key);
    if (touch) await send('touchStart', ...a); else await page.mouse.down();
    const picked = await root('data-gesture');
    try {
      if (touch) {
        for (let i=1;i<=steps;i++) await send('touchMove', ...a.map((v,k)=>v+(b[k]-v)*i/steps));
      } else await page.mouse.move(...b, { steps });
    } finally {
      if (touch) await send('touchEnd'); else await page.mouse.up();
      if (key) await page.keyboard.up(key);
    }
    await settle();
    if (gesture) assert.equal(picked, gesture, 'pointer target');
    assert.equal(await root('data-gesture'), null, 'released gesture');
    if (key !== 'Alt') assert.equal(await root('viewBox'), box, 'figure edit moved camera');
  };
  const moveMarker = async (selector, dx, dy, options, index) => {
    const a = await xy(selector, index);
    await drag(a, [a[0] + dx, a[1] + dy], options);
  };
  return { root, screen, settle, parts, xy, drag, moveMarker };
}

async function audit(id, page, g) {
  const { root, drag, parts, xy, moveMarker, settle } = g;
  const picture = () => parts(lab);
  const observe = () => page.evaluate(() => document.documentElement.mathDiagram.snapshot().observations);
  const changed = async (selector, before) => assert.notDeepEqual(await parts(selector), before, selector);
  const same = async (selector, before) => assert.deepEqual(await parts(selector), before, selector);

  if (id.startsWith('cycle-maplab-')) {
    const a = await xy(mapPoint);
    const image = await xy(mapPoint, -1);
    await drag(a, [a[0] - 18, a[1] - 12]);
    assert.notDeepEqual(await xy(mapPoint), a);
    assert.notDeepEqual(await xy(mapPoint, -1), image, 'forward image follows input');
    const before = await picture();
    const b = await xy(mapPoint, -1);
    await drag(b, [b[0] + 16, b[1] - 13]);
    if (id.endsWith('log') || id.endsWith('root')) {
      assert.deepEqual(await picture(), before, 'derived output rejected inverse drag');
    } else {
      assert.notDeepEqual(await picture(), before, 'inverse drag');
      const c = await xy(mapPoint, -1);
      close(c[0] - b[0], 16, 2);
      close(c[1] - b[1], -13, 2);
    }
    const linear = /collapse|shear|stretch/.test(id);
    if (linear) {
      // Use the time control to reach the collapse matrix at phase 1/4.
      if (id.endsWith('collapse')) {
        for (let i = 0; i < 36; i++) await page.keyboard.press('ArrowRight');
        assert.equal((await observe()).rank, 1);
        const singular = await picture();
        await moveMarker(mapPoint, 10, -16, undefined, -1);
        assert.deepEqual(await picture(), singular, 'rank-one inverse rejected');
      }
      const { columns, imagePixelsPerUnit: unit } = await observe();
      const column = [540 + columns[0][0] * unit, 177 - columns[0][1] * unit];
      const beforeImage = await xy(mapPoint, -1);
      await drag(column, [column[0] - 12, column[1] - 18]);
      assert.notDeepEqual(await xy(mapPoint, -1), beforeImage, 'basis edit changes linked image');
    } else if (id.endsWith('square')) {
      const input = await xy(mapPoint);
      const alternate = await xy(`${lab} svg:first-of-type circle[r="4"][fill="none"]`);
      await drag(alternate, [alternate[0] - 12, alternate[1] - 12]);
      assert.notDeepEqual(await xy(mapPoint), input, 'alternate preimage is a handle');
    }
    const state = await picture();
    await drag([360, 92], [380, 106]);
    assert.deepEqual(await picture(), state, 'unbound map background');
    return;
  }

  if (id.startsWith('cycle-local-')) {
    const point = `${lab} circle[r="7"]`;
    const before = await picture();
    const start = await xy(point);
    if (id.endsWith('helix')) await drag(start, [433.54, 241.98], { gesture: 'point' });
    else if (id.endsWith('stationary')) await moveMarker(point, 66, 20, { gesture: 'point' });
    else await moveMarker(point, -28, -34, { gesture: 'point' });
    assert.notDeepEqual(await xy(point), start, 'projected point follows constrained solve');
    assert.notDeepEqual(await picture(), before, 'local construction recomputed');
    if (!/helix|stationary/.test(id)) {
      const domain = `${lab} circle[r="6"]`;
      const a = await xy(domain);
      const p = await xy(point);
      await drag([545, 95], [549, 108], { gesture: 'domain' });
      assert.notDeepEqual(await xy(domain), a);
      assert.notDeepEqual(await xy(point), p, 'domain edit updates projected point');
      await drag(await xy(domain), [693, 150], { gesture: 'domain' });
      assert.ok((await observe()).boundary.length, 'domain boundary');
      // Reach the directional stage with the authored keyboard control.
      for (let i = 0; i < 3 && (await observe()).stage !== 2; i++) await page.keyboard.press('g');
      const direction = `${lab} circle[r="4.5"]`;
      const h = await xy(direction);
      const fixed = await xy(point);
      await drag(h, [h[0] - 15, h[1] - 24], { gesture: 'direction' });
      assert.notDeepEqual(await xy(direction), h, 'direction handle rotates');
      assert.deepEqual(await xy(point), fixed, 'direction edit preserves selected point');
      const state = await picture();
      await drag([655, 265], [623, 246], { gesture: 'domain' });
      assert.deepEqual(await picture(), state, 'derived panel rejects direct edit');
    }
    const orbitBefore = await picture();
    const domainMarker = `${lab} circle[r="6"]`;
    const domainBefore = await parts(domainMarker);
    await drag([90, 85], [136, 107], { key: 'Shift', gesture: 'orbit' });
    assert.notDeepEqual(await picture(), orbitBefore);
    await same(domainMarker, domainBefore);
    return;
  }

  if (/cycle-level-(quartic|sphere|torus)-cut/.test(id)) {
    const plane = `${lab} path[stroke-width="0"][fill]:not([fill="none"])`;
    const flat = `${lab} path[stroke-width="2.3"]`;
    const projected = `${lab} path[stroke-width="2.45"]`;
    const before = await parts(plane);
    const outline = await parts(flat);
    const rim = await parts(projected);
    await drag([543, 168], [543, 147], { gesture: 'height' });
    await changed(plane, before);
    await changed(flat, outline);
    await changed(projected, rim);
    const polygon = await page.evaluate(() => document.documentElement.mathDiagram.snapshot()
      .handles.find(handle => handle.action === 'height').polygon.slice(0, 4));
    const center = [0, 1].map(i => polygon.reduce((sum, p) => sum + p[i], 0) / polygon.length);
    const pickedHeight = (await observe()).height;
    await drag(center, [center[0], center[1] + 14], { gesture: 'height' });
    assert.ok((await observe()).height < pickedHeight, 'direct plane follows drag');
    const section = await parts(flat);
    const tilted = await parts(plane);
    await drag([543, 168], [573, 198], { key: 'Shift', gesture: 'orbit' });
    await changed(plane, tilted);
    await same(flat, section);
    await drag([543, 168], [543, -260], { gesture: 'height', steps: 1 });
    const limit = id.includes('quartic') ? 1.25 : id.includes('sphere') ? 1.3 : 1.7;
    close((await observe()).requestedHeight, limit, 0.001);
    return;
  }

  if (id.startsWith('cycle-level-')) {
    if (id.endsWith('annulus')) {
      const fill = `${lab} path[fill-rule="evenodd"]`;
      const initial = await parts(fill);
      await drag([395, 170], [440, 170]);
      await changed(fill, initial);
      await drag([440, 170], [320, 170]);
      assert.equal((await observe()).innerRadius, 0);
      assert.equal((await parts(fill))[0].match(/M/g).length, 1, 'hole disappears');
      await drag([360, 170], [515, 170]);
      assert.equal((await observe()).area, 0);
    } else if (id.endsWith('lens')) {
      await drag([360, 170], [500, 170]);
      assert.equal((await observe()).contact, 'disjoint');
      assert.equal((await observe()).area, 0);
      await drag([500, 170], [335, 170]);
      assert.equal((await observe()).separation, 0);
      close((await observe()).area, Math.PI);
    } else if (id.endsWith('between')) {
      const marker = `${lab} circle[r="7"]`;
      const a = await xy(marker, -2);
      const b = await xy(marker, -1);
      const fill = `${lab} path[stroke-width="0"]`;
      const region = await parts(fill);
      await drag(a, [a[0] + 30, a[1]]);
      await changed(fill, region);
      assert.deepEqual(await xy(marker, -1), b);
      await drag(await xy(marker, -2), [b[0] + 60, b[1]]);
      assert.deepEqual(await xy(marker, -2), b, 'bounds cannot cross');
      assert.equal((await observe()).area, 0);
    } else {
      const paths = `${lab} path[stroke-width="2.3"]`;
      const before = await picture();
      const contours = await parts(paths);
      await drag([415, 125], [454, 213]);
      assert.notDeepEqual(await picture(), before);
      await changed(paths, contours);
      await drag([454, 213], [490, 35]);
      const edge = await picture();
      await drag([490, 35], [512, 27]);
      assert.deepEqual(await picture(), edge, 'sampling clamps outside domain');
    }
    return;
  }

  if (id.startsWith('physicslab-')) {
    if (/beats|odd-harmonics/.test(id)) {
      const phasor = `${lab} circle[r="4.5"]`;
      const wave = `${lab} circle[r="4"]`;
      const a = await xy(phasor);
      const b = await xy(wave);
      await moveMarker(phasor, -23, 28, { gesture: 'phase' });
      assert.notDeepEqual(await xy(phasor), a);
      assert.notDeepEqual(await xy(wave), b, 'phase changes linked waveform cursor');
      const [x, y] = await xy(phasor);
      close((await xy(wave))[1], y, 0.1);
      await drag([460, 162], [550, 170]);
      close((await xy(wave))[0], 550, 1);
      assert.notEqual((await xy(phasor))[0], x);
      const state = await picture();
      await drag([430, 319], [485, 330]);
      assert.deepEqual(await picture(), state, 'spectrum bars reject waveform edits');
    } else if (/pendulum/.test(id)) {
      const bob = `${lab} circle[r="8"]`;
      const portrait = `${lab} circle[r="5"]`;
      const portraitCurve = `${lab} path[stroke-width="1.65"]`;
      const a = await xy(bob);
      const p = await parts(portraitCurve);
      await drag(a, [195, 205]);
      const b = await xy(bob);
      close(Math.hypot(b[0] - 145, b[1] - 145), 90);
      await changed(portraitCurve, p);
      close((await observe()).angle, Math.atan2(50, 60), 0.03);
      const state = await picture();
      await drag(await xy(portrait), [400, 200]);
      assert.deepEqual(await picture(), state, 'phase portrait rejects direct edits');
    } else if (/angle|media/.test(id)) {
      const hit = `${lab} circle[r="4.5"]`;
      const [x, y] = await xy(hit);
      await drag([x, y], [x + 125, y]);
      assert.ok((await xy(hit))[0] > x + 120);
      const ray = await observe();
      close(ray.thetaReflected, ray.thetaIncident);
      assert.equal(ray.thetaTransmitted === null, id.endsWith('critical-angle'));
      const state = await picture();
      await drag([(await xy(hit))[0] + 35, y + 71], [580, y + 100]);
      assert.deepEqual(await picture(), state, 'derived ray does not set incidence');
    } else {
      const seed = `${lab} circle[r="6"]`;
      const tracer = `${lab} circle[r="4.5"]`;
      const a = await xy(seed);
      await drag([328, 212], [405, 220]);
      const next = await xy(seed);
      assert.notDeepEqual(next, a);
      assert.deepEqual(await xy(tracer), next);
      const trace = `${lab} path:has(+ circle[r="6"])`;
      const trajectory = await parts(trace);
      assert.ok(trajectory.length);
      await moveMarker(tracer, -30, -40);
      assert.notDeepEqual(await xy(tracer), next);
      assert.deepEqual(await xy(seed), next, 'tracer scrub preserves seed');
      await same(trace, trajectory);
      await drag([323, 221], [660, 315]);
      close((await xy(seed))[0], 492, 3);
    }
    return;
  }

  if (/sphere|ring-section/.test(id)) {
    const linked = '[data-linked]';
    const body = '[data-body]';
    const height = async () => Number(await root('data-height'));
    const h = await height();
    const flat = await parts(linked);
    const mesh = await parts(body);
    await drag([82, 98], [126, 117], { key: 'Shift' });
    await changed(body, mesh);
    await same(linked, flat);
    close(await height(), h);
    const planeHit = await page.locator('polygon[data-plane]').first().evaluate(p => {
      const r = p.getBoundingClientRect();
      for (let y = Math.max(1, r.top); y < Math.min(innerHeight, r.bottom); y += 2) {
        for (let x = Math.max(1, r.left); x < Math.min(innerWidth, r.right); x += 2) {
          // Avoid a half-pixel sliver at the polygon border. Touch digitizers
          // can round either coordinate before dispatching pointerdown.
          if (![[0,0],[2,2],[2,-2],[-2,2],[-2,-2]].every(([dx,dy])=>
            document.elementFromPoint(x+dx, y+dy)?.closest('[data-plane]'))) continue;
          const root = document.documentElement;
          const q = new DOMPoint(x, y).matrixTransform(root.getScreenCTM().inverse());
          return [q.x, q.y];
        }
      }
      return null;
    });
    assert.ok(planeHit, 'plane hit target visible');
    const before = await parts('[data-views]');
    await drag(planeHit, [planeHit[0], planeHit[1] - 21]);
    assert.ok(Math.abs((await height()) - h) > 0.03);
    await changed(linked, flat);
    await changed('[data-views]', before);
    if (id === 'oblique-sphere') {
      // Reset and rezoom to start the inverse from the known positive branch.
      await page.keyboard.press('Home');
      await zoom(page, g);
      await drag([644, 180], [620, 180]);
      close(await height(), 4, 0.05);
      await drag([620, 180], [681, 180]);
      close(await height(), 0, 0.001);
      await drag([668, 180], [644, 180]);
      close(await height(), 3, 0.05);
    } else {
      await page.keyboard.press('Home');
      await zoom(page, g);
      const last = await height();
      const section = await parts(linked);
      const ring = await page.locator(`${linked} circle[data-ring]`).evaluateAll(nodes =>
        nodes.filter(n => n.getAttribute('visibility') !== 'hidden').map(n => [n.r.baseVal.value, 180]));
      assert.ok(ring.length);
      await drag([548 + ring[0][0], 180], [558 + ring[0][0], 201]);
      close(await height(), last, 0.001);
      await same(linked, section);
      for (let i = 0; i < 50; i++) await page.keyboard.press('ArrowUp');
      await settle();
      close(await height(), 0.88, 0.001);
    }
    return;
  }

  assert.ok(['sine-jet', 'punctured-curve'].includes(id), id);
  const marker = `${lab} circle[r="3.3"]`;
  const paths = `${lab} path`;
  const start = await picture();
  const point = await xy(marker);
  await drag(point, [point[0] + (id === 'sine-jet' ? 85 : 46), point[1] + 24]);
  assert.notDeepEqual(await xy(marker), point);
  assert.notDeepEqual(await picture(), start);
  const tangent = await parts(`${lab} path[stroke-width="1.45"]`);
  if (id === 'sine-jet') {
    assert.ok((await parts(`${lab} path[stroke-width="1.65"]`)).length, 'Taylor curve');
    await drag(await xy(marker), [470, 200]);
    await changed(`${lab} path[stroke-width="1.45"]`, tangent);
  } else {
    await drag(await xy(marker), [570, 185]);
    assert.equal(await page.locator(marker).count(), 0, 'offscreen value suppresses derivative');
    assert.ok((await parts(paths)).length, 'base trace survives');
    const holeX = 33 + 654 * 0.6;
    await drag([holeX - 20, 180], [holeX, 180]);
    const nearHole = await observe();
    close(nearHole.x, 1, 0.025);
    assert.ok(nearHole.holes.some(hole => Math.abs(hole.x - 1) < 0.001), 'removable hole persists');
  }
}

async function zoom(page, { root, screen, settle }) {
  const box = (await root('viewBox')).split(' ').map(Number);
  const anchor = [box[0] + box[2] / 2, box[1] + box[3] / 2];
  const a = await screen(anchor);
  await page.mouse.move(...a);
  await page.mouse.wheel(0, -45);
  await settle();
  const next = (await root('viewBox')).split(' ').map(Number);
  assert.ok(next[2] < box[2]);
  const b = await screen(anchor);
  close(a[0], b[0], 1);
  close(a[1], b[1], 1);
}

async function main() {
  const ids = frozen ? Object.keys(frozen) : fs.readdirSync(figures, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && fs.existsSync(path.join(figures, entry.name, entry.name + '.dd')))
    .map(entry => entry.name).sort();
  assert.equal(ids.length, 32);
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const results = [];
  try {
    const hasTouch = process.env.DDRAW_TOUCH === '1';
    const context = await browser.newContext({ offline: true, hasTouch });
    const page = await context.newPage();
    const cdp = hasTouch ? await context.newCDPSession(page) : null;
    const errors = [];
    const network = [];
    page.on('pageerror', err => errors.push(err.message));
    page.on('request', request => {
      if (/^https?:/.test(request.url())) network.push(request.url());
    });
    console.log(`Chromium ${browser.version()}, Node ${process.version}`);
    for (const [width, theme] of [[365, 'light'], [720, 'dark']]) {
      await page.setViewportSize({ width, height: Math.ceil(width / 2) });
      for (const id of ids) {
        const label = `${width} ${theme} ${id}`;
        errors.length = network.length = 0;
        try {
          const source = frozen ? frozen[id] : fs.readFileSync(path.join(figures, id, id + '.dd'), 'utf8').trim();
          const { svg } = sdk.generateDiagram(source, { format: 'interactive-svg', theme });
          await page.goto('data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64'));
          assert.equal(await page.locator('parsererror').count(), 0);
          const g = gestures(page, cdp);
          const content = `${lab},[data-body],[data-views]`;
          const initial = await g.parts(content);
          assert.ok(initial.length);
          const originalBox = await g.root('viewBox');
          await zoom(page, g);
          assert.deepEqual(await g.parts(content), initial, 'zoom changed model');
          const zoomed = await g.root('viewBox');
          await g.drag([330, 167], [350, 181], { key: 'Alt' });
          assert.notEqual(await g.root('viewBox'), zoomed, 'Alt-drag pans');
          assert.deepEqual(await g.parts(content), initial, 'pan changed model');
          await g.drag([350, 181], [330, 167], { key: 'Alt' });
          await audit(id, page, g);
          await page.keyboard.press('Home');
          await g.settle();
          assert.equal(await g.root('viewBox'), originalBox, 'Home restores camera');
          assert.deepEqual(await g.parts(content), initial, 'Home restores construction');
          if (hasTouch) {
            await zoom(page, g);
            await page.locator('svg').first().focus();
            await page.keyboard.press('ArrowRight');
            await g.settle();
            assert.notDeepEqual(await g.parts(content), initial, 'keyboard movement after zoom');
            await page.keyboard.press('Home');
            await g.settle();
            assert.deepEqual(await g.parts(content), initial, 'keyboard reset after zoom');
          }
          console.log('PASS', label);
          results.push(true);
        } catch (error) {
          console.log('FAIL', label, error.message.split('\n').filter(Boolean).slice(0, 3).join(' '), error.stack.split('\n').find(line => line.includes('at audit')));
          results.push(false);
        }
        if (errors.length || network.length) {
          console.log('ERROR', label, { errors, network });
          results[results.length - 1] = false;
        }
      }
    }
  } finally {
    await browser.close();
  }
  console.log(`${results.filter(Boolean).length}/${results.length} figure/view combinations passed`);
  if (results.includes(false)) process.exitCode = 1;
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
