const assert = require('node:assert/strict');
const path = require('node:path');
const engine = require('../sdk/node_modules/playwright')[process.env.STUDIO_BROWSER || 'chromium'];

const radians = degrees => degrees * Math.PI / 180;
const polar = (radius, degrees) => [radius * Math.cos(radians(degrees)), radius * Math.sin(radians(degrees))];

const drawing = [
  'A=(-4,-2)', 'B=(-2,-2)', 'C=(-4,2)', 'O=(0,0)',
  'S=slide(A,B,.5)', 'R=arc(O,2,330,420)', 'P=drag(2.8,1,2.4,4,.8,2.4)',
  'M=mid(R,P)', 'segment(A,B)', 'segment(R,P)', 'segment(C,P)',
  'names(S,R,P,M)',
  'label(S,Segment_position)', 'label(R,Wrapped_angle)', 'label(P,Box_position)',
  'label(M,Moving_midpoint)', 'view(-6,6,-3.6,3.6)',
  'move(S,-2.5,-2)', 'swing(R,45)', 'move(P,3.5,1.2)',
].join(';');

function close(actual, expected, message, tolerance = 1e-6) {
  assert.ok(Math.abs(actual - expected) <= tolerance, message + ' (' + actual + ' vs ' + expected + ')');
}

function point(actual, expected, message, tolerance) {
  close(actual[0], expected[0], message + ' x', tolerance);
  close(actual[1], expected[1], message + ' y', tolerance);
}

async function run(sdkDir) {
  const {generateDiagram} = require(path.resolve(sdkDir, 'index.cjs'));
  const browser = await engine.launch({executablePath: engine.name() === 'chromium' ? process.env.CHROMIUM_PATH : undefined});
  try {
    for (const [theme, width] of [['light', 980], ['dark', 460]]) {
      await checkFigure(browser, generateDiagram, sdkDir, theme, width);
    }
  } finally {
    await browser.close();
  }
}

async function checkFigure(browser, generateDiagram, sdkDir, theme, width) {
  const page = await browser.newPage({viewport: {width, height: 650}});
  try {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route(/^https?:/, route => route.abort());
    const artifact = generateDiagram(drawing, {format: 'interactive-svg', theme});
    await page.goto('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(artifact.svg));
    const handle = id => page.locator('#canvas [data-control="' + id + '"]');
    await handle('S').waitFor({state: 'attached'});
    const snapshot = () => page.evaluate(() => document.documentElement.mathDiagram.snapshot());
    const frame = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const startDrag = async id => {
      const box = await handle(id).boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
    };
    const screen = (x, y) => page.evaluate(([x, y]) => {
      const marker = id => {
        const node = document.querySelector('#canvas circle[data-link="' + id + '"]');
        return new DOMPoint(node.cx.baseVal.value, node.cy.baseVal.value).matrixTransform(node.getScreenCTM());
      };
      const a = marker('A'), b = marker('B'), c = marker('C');
      return [a.x + (x + 4) * (b.x - a.x) / 2, a.y + (y + 2) * (c.y - a.y) / 4];
    }, [x, y]);
    const dragTo = async (x, y) => {
      await page.mouse.move(...await screen(x, y));
      await frame();
      return snapshot();
    };
    const labelOffset = (id, name) => page.evaluate(([id, name]) => {
      const label = [...document.querySelectorAll('#canvas text')].find(node => node.textContent === name);
      const marker = document.querySelector('#canvas circle[data-control="' + id + '"]');
      if (!label || !marker) throw Error('Could not measure label and marker for ' + name);
      const center = node => {
        const {x, y, width, height} = node.getBoundingClientRect();
        return [x + width / 2, y + height / 2];
      };
      const a = center(label), b = center(marker);
      return a.map((value, index) => value - b[index]);
    }, [id, name]);
    const initial = await snapshot();
    const points = initial.observations.points;
    point(points.S, [-3, -2], 'segment starts halfway');
    await startDrag('S');
    for (const [target, expected] of [[[-5, -1.5], [-4, -2]], [[-1.6, -2.5], [-2, -2]]]) {
      const {observations: {points: state}} = await dragTo(...target);
      point(state.S, expected, 'beyond endpoint');
      assert.deepEqual(state.R, points.R, 'segment drag leaves arc alone');
      assert.deepEqual(state.P, points.P, 'segment drag leaves box alone');
    }
    await page.mouse.up();
    const initialOffset = await labelOffset('R', 'Wrapped_angle');
    await startDrag('R');
    let previousAngle = 330;
    for (const degrees of [315, 335, 340, 345, 350, 355, 360, 365, 370, 375, 380, 385, 390, 400, 410, 420, 435]) {
      const {observations: {points: state}} = await dragTo(...polar(2.4, degrees));
      const [x, y] = state.R;
      const angle = 360 + Math.atan2(y, x) * 180 / Math.PI;
      close(Math.hypot(x, y), 2, 'arc radius');
      close(angle, Math.max(330, Math.min(420, degrees)), 'continuous arc projection', 1);
      assert.ok(angle >= previousAngle - 1e-6, 'arc reverses direction across the wrap');
      previousAngle = angle;
      point(state.M, [(x + state.P[0]) / 2, (y + state.P[1]) / 2], 'dependent midpoint');
      point(state.S, [-2, -2], 'arc drag leaves segment alone');
      assert.deepEqual(state.P, points.P, 'arc drag leaves box alone');
      point(await labelOffset('R', 'Wrapped_angle'), initialOffset, 'arc label offset during drag', 2);
    }
    await page.mouse.up();
    await frame();
    point(await labelOffset('R', 'Wrapped_angle'), initialOffset, 'arc label offset on release', 2);
    const api = (method, argument) => page.evaluate(([method, argument]) =>
      document.documentElement.mathDiagram[method](argument), [method, argument]);
    const direct = await api('setParameters', {SX: -3.2, SY: -2, RX: 2, RY: 0, PX: 3.65, PY: 1.65});
    point(direct.observations.points.S, [-3.2, -2], 'direct segment edit');
    point(direct.observations.points.R, [2, 0], 'direct arc edit past the swing limit');
    point(direct.observations.points.P, [3.65, 1.65], 'direct box edit off the motion track');
    const history = await api('historyState');
    for (const [patch, diagnostic] of [
      [{SX: -4.25, PX: 3.8}, /outside domain.*S/],
      [{RX: -2, RY: 0, SX: -2.75}, /outside domain.*R/],
      [{PY: 2.45, SX: -2.75}, /outside domain.*P/],
      [{PX: Infinity}, /finite point/],
      [{missing: 0}, /Unknown parameter/],
    ]) {
      await assert.rejects(api('setParameters', patch), diagnostic);
      assert.deepEqual(await snapshot(), direct, 'rejected edit keeps the whole prior state');
      assert.deepEqual(await api('historyState'), history, 'rejected edit leaves history alone');
    }

    await handle('S').press('ArrowRight');
    const keyedSegment = await snapshot();
    assert.ok(keyedSegment.observations.points.S[0] > -3.2, 'right arrow moves segment');
    close(keyedSegment.observations.points.S[1], -2, 'segment keyboard domain');
    assert.deepEqual(keyedSegment.observations.points.R, direct.observations.points.R);
    assert.deepEqual(keyedSegment.observations.points.P, direct.observations.points.P);

    await handle('R').press('ArrowUp');
    const keyedArc = await snapshot();
    assert.ok(keyedArc.observations.points.R[1] > 0, 'up arrow advances arc from zero degrees');
    close(Math.hypot(...keyedArc.observations.points.R), 2, 'arc keyboard radius');
    assert.deepEqual(keyedArc.observations.points.S, keyedSegment.observations.points.S);
    assert.deepEqual(keyedArc.observations.points.P, keyedSegment.observations.points.P);

    await handle('P').press('=');
    const zoomed = await snapshot();
    assert.ok(zoomed.viewport.zoom > keyedArc.viewport.zoom, 'equals key zooms the SVG');
    assert.deepEqual(zoomed.observations, keyedArc.observations, 'zoom preserves geometry');
    await handle('P').press('ArrowDown');
    const keyedBox = await snapshot();
    assert.ok(keyedBox.observations.points.P[1] < 1.65, 'down arrow moves box at new zoom');
    close(keyedBox.observations.points.P[0], 3.65, 'vertical keyboard movement preserves x');

    await startDrag('P');
    for (const [target, expected] of [[[4.4, 2.8], [4, 2.4]], [[2.1, .4], [2.4, .8]]]) {
      const {viewport, observations: {points: state}} = await dragTo(...target);
      assert.deepEqual(viewport, keyedBox.viewport, 'dragging the box handle must preserve the zoomed viewport');
      point(state.P, expected, 'box corner under zoom');
      assert.deepEqual(state.S, keyedBox.observations.points.S);
      assert.deepEqual(state.R, keyedBox.observations.points.R);
    }
    await page.mouse.up();
    await handle('P').press('Escape');
    assert.deepEqual(await snapshot(), initial, 'escape restores the original handles and viewport');
    assert.deepEqual(errors, []);
    console.log('PASS', sdkDir, engine.name(), theme, width + 'px', 'independent drag, keyboard, validated edits, zoom, labels and reset');
  } finally {
    await page.close();
  }
}

run(process.argv[2] || 'sdk').catch(error => {
  console.error(error);
  process.exitCode = 1;
});
