const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const path = require('node:path');
const { chromium } = require('../sdk/node_modules/playwright');
const { generateDiagram, sampleDrawing } = require('../sdk');
const { readStudy } = require('../sdk/studies.cjs');

const repo = path.resolve(__dirname, '..');
const out = path.resolve(process.argv[2]||'output/critical-views');
const critical = Math.asin(2 / 3);
const opticsStop = .82 * (critical * 180 / Math.PI - 25) / 35;
const ringPhase = height => (Math.acos(.38 / .88) - Math.acos(height / .88)) / (2 * Math.PI);
const studies = {
  'oblique-sphere': {
    initial: 0, tangent: Math.acos(3 / 5) / (2 * Math.PI),
    outside: { phase: 0, source: 'cut(sphere(5),plane(2,1,2,15.3)).linked.inverse.range(-5.4,5.4)' },
    'edge-on': { phase: 0, edit: '.view(0,-45)' }
  },
  'ring-section': { annulus: 0, merged: ringPhase(.7), empty: ringPhase(.8) },
  'cycle-local-saddle': { diagonal: 0, stationary: .5, 'stationary-details': { phase: .5, edit: '.details()' } },
  'cycle-local-wave': { boundary: 0, interior: .5, 'boundary-details': { phase: 0, edit: '.details()' } },
  'cycle-maplab-collapse': { regular: 0, singular: .25, reversed: .5, 'singular-details': { phase: .25, edit: '.details()' } },
  'cycle-maplab-square': { initial: 0, opposite: .5, 'opposite-details': { phase: .5, edit: '.details()' } },
  'physicslab-pendulum': { release: 0, crossing: .068, late: .99, 'late-details': { phase: .99, edit: '.details()' } },
  'physicslab-damped-pendulum': { release: 0, decaying: .5, late: .99, 'late-details': { phase: .99, edit: '.details()' } },
  'physicslab-critical-angle': {
    below: (opticsStop - .01) / 2, grazing: (opticsStop + .09) / 2, above: (opticsStop + .20) / 2,
    'grazing-details': { phase: (opticsStop + .09) / 2, edit: '.details()' }
  },
  'physicslab-reversed-media': { initial: 0, peak: .5, 'peak-details': { phase: .5, edit: '.details()' } },
  'physicslab-odd-harmonics': {
    fundamental: 0, staged: .5, full: .8, overshoot: .8125, reset: 1,
    'full-details': { phase: .8, edit: '.details()' }
  },
  'physicslab-beats': {
    crest: 0, cancellation: .5, repeat: 1, 'cancellation-details': { phase: .5, edit: '.details()' },
    'edited-open': { phase: .8, source: 'waves(2,0,term(1,5,90),term(1,5.6,90))' }
  }
};

function near(actual, expected, tolerance = 1e-8) {
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} ≠ ${expected}`);
}

function verify(o) {
  near(o['oblique-sphere'].initial.radius, 4);
  assert.equal(o['oblique-sphere'].tangent.type, 'point');
  assert.equal(o['oblique-sphere'].outside.type, 'empty');
  near(o['oblique-sphere']['edge-on'].radius, 4);
  assert.deepEqual(Object.values(o['ring-section']).map(s => s.type), ['annulus', 'circle', 'empty']);
  near(o['ring-section'].merged.radii[0], 2);
  const saddle = o['cycle-local-saddle'];
  near(saddle.diagonal.gradient[0], 1);
  near(saddle.diagonal.gradient[1], -1);
  near(saddle.diagonal.directionalSlope, 0);
  assert.equal(saddle.stationary.steepestDirection, null);
  const wave = o['cycle-local-wave'].boundary;
  const waveHeight = (x, y) => Math.sin(x) * Math.cos(y) + .15 * x;
  const h = 1e-5;
  const dx = (waveHeight(2, .4) - waveHeight(2 - h, .4)) / h;
  const dy = (waveHeight(2, .4 + h) - waveHeight(2, .4 - h)) / (2 * h);
  assert.deepEqual(wave.boundary, ['uMax']);
  near(wave.directionalSlope, dx * Math.cos(125 * Math.PI / 180) + dy * Math.sin(125 * Math.PI / 180), 1e-5);
  const linear = o['cycle-maplab-collapse'];
  assert.equal(linear.singular.rank, 1);
  near(linear.singular.signedArea, 0);
  near(linear.reversed.signedArea, -1);
  const square = o['cycle-maplab-square'];
  square.initial.image.forEach((value, i) => near(value, square.opposite.image[i]));
  square.initial.input.forEach((value, i) => near(value, -square.opposite.input[i]));
  const pendulum = o['physicslab-pendulum'];
  near(pendulum.late.energy, pendulum.release.energy, 2e-6);
  assert.ok(pendulum.release.energyDrift < pendulum.release.coarseEnergyDrift);
  const smallL = sampleDrawing('pendulum(1,1,0,4,.04,9.81,1)', 0).observations;
  const largeL = sampleDrawing('pendulum(1,4,0,4,.04,9.81,1)', 0).observations;
  near(smallL.period, 2 * Math.PI / Math.sqrt(9.81), .0001);
  near(largeL.period / smallL.period, 2, .0001);
  const damped = o['physicslab-damped-pendulum'];
  assert.ok(damped.release.energy > damped.decaying.energy && damped.decaying.energy > damped.late.energy);
  assert.ok(damped.late.largestGain <= 1e-8);
  const ray = o['physicslab-critical-angle'];
  assert.ok(ray.below.thetaIncident < critical && ray.below.thetaTransmitted < Math.PI / 2);
  near(ray.grazing.thetaIncident, critical);
  near(ray.grazing.thetaTransmitted, Math.PI / 2);
  assert.equal(ray.above.thetaTransmitted, null);
  const reverse = o['physicslab-reversed-media'].peak;
  assert.equal(reverse.criticalAngle, null);
  near(reverse.thetaTransmitted, Math.asin(Math.sin(Math.PI / 3) / 1.5));
  const harmonics = o['physicslab-odd-harmonics'];
  for (const { time, gains, value } of Object.values(harmonics)) {
    near(value, [1, 3, 5, 7].reduce((sum, n, i) => sum + gains[i] * Math.sin(2 * Math.PI * n * time) / n, 0));
  }
  assert.ok(harmonics.full.spectrumVisible);
  near(harmonics.fundamental.value, harmonics.reset.value);
  const beats = o['physicslab-beats'];
  near(beats.cancellation.value, 0);
  near(beats.crest.value, beats.repeat.value);
  near(beats['edited-open'].beatFrequency, .6);
  assert.equal(beats['edited-open'].loopCloses, false);
}

async function main() {
  await fs.mkdir(out, { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({ offline: true, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const failures = [];
  page.on('pageerror', error => failures.push(error.message));
  page.on('request', request => {
    if (/^https?:/.test(request.url())) failures.push(request.url());
  });
  const git = (...args) => execFileSync('git', args, { cwd: repo });
  const evidence = {
    chromium: browser.version(),
    revision: git('rev-parse', 'HEAD').toString().trim(),
    sdkDiffSha256: createHash('sha256').update(git('diff', 'HEAD', '--', 'sdk')).digest('hex'),
    sdkStatus: git('status', '--short', '--', 'sdk').toString().trimEnd(),
    observations: {},
    captures: [],
    browserChecks: []
  };
  try {
    for (const [study, states] of Object.entries(studies)) {
      const original = readStudy(study);
      const observations = evidence.observations[study] = {};
      for (const [state, config] of Object.entries(states)) {
        const { phase, source = original + (config.edit || '') } = typeof config === 'number' ? { phase: config } : config;
        for (const theme of ['light', 'dark']) {
          const sample = sampleDrawing(source, phase, { theme });
          if (theme === 'light') observations[state] = sample.observations;
          else assert.deepEqual(sample.observations, observations[state]);
          for (const width of [365, 720]) {
            const [,, viewWidth, viewHeight] = sample.svg.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
            await page.setViewportSize({ width, height: Math.ceil(width * viewHeight / viewWidth) });
            await page.setContent('<!doctype html><style>body{margin:0}body>svg{display:block;width:100%;height:auto}</style>' + sample.svg);
            const svg = page.locator('body > svg');
            const file = `${study}--${state}--${theme}-${width}.png`;
            await svg.screenshot({ path: path.join(out, file) });
            const measurements = await svg.evaluate(root => {
              const labels = [...root.querySelectorAll('text')].filter(el => el.getClientRects().length);
              return labels.map(el => {
                const { x, y, width, height } = el.getBoundingClientRect();
                return { text: el.textContent, x, y, width, height, font: parseFloat(getComputedStyle(el).fontSize) };
              });
            });
            evidence.captures.push({ file, study, state, source, phase, theme, width, labels: measurements });
          }
        }
      }
      const tiles = await Promise.all(evidence.captures.filter(item => item.study === study).map(async item => {
        const image = await fs.readFile(path.join(out, item.file), 'base64');
        return '<figure><figcaption>' + item.state + ' · ' + item.theme + ' · ' + item.width
          + '</figcaption><img src="data:image/png;base64,' + image + '"></figure>';
      }));
      await page.setViewportSize({ width: 1240, height: 1000 });
      await page.setContent('<!doctype html><style>body{margin:0;background:#ddd;font:14px sans-serif}'
        + 'main{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}figure{margin:0}'
        + 'img{display:block;width:100%}figcaption{padding:3px 6px}</style><main>' + tiles.join('') + '</main>');
      await page.locator('main').screenshot({ path: path.join(out, study + '--sheet.png') });
      console.log(study, Object.keys(states).length * 4, 'screenshots');
    }
    for (const theme of ['light', 'dark']) {
      for (const width of [365, 720]) {
        await page.setViewportSize({ width, height: Math.ceil(width / 2) });
        const open = async (study, format) => {
          const { svg } = generateDiagram(readStudy(study), { theme, format });
          await page.goto('data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64'));
          return page.locator('svg').first();
        };
        const capture = async (svg, study, state) => {
          const file = `${study}--${state}--${theme}-${width}.png`;
          await svg.screenshot({ path: path.join(out, file) });
          return file;
        };

        const poster = await open('physicslab-odd-harmonics', 'static-svg');
        evidence.browserChecks.push({
          file: await capture(poster, 'physicslab-odd-harmonics', 'static-poster'),
          labels: await poster.locator('text').allTextContents()
        });

        const map = await open('cycle-maplab-collapse', 'interactive-svg');
        await map.focus();
        for (let i = 0; i < 36; i++) await page.keyboard.press('ArrowRight');
        near(Number(await map.getAttribute('data-phase')), .25);
        const geometry = page.locator('[data-lab]');
        const before = await geometry.innerHTML();
        const scale = width / 720;
        await page.mouse.move(579 * scale, 177 * scale);
        await page.mouse.down();
        await page.mouse.move(601 * scale, 160 * scale, { steps: 4 });
        await page.mouse.up();
        assert.equal(await geometry.innerHTML(), before);
        evidence.browserChecks.push({
          file: await capture(map, 'cycle-maplab-collapse', 'live-singular-after-drag'),
          check: 'Output drag at rank one retains the traced input and output'
        });

        const animated = async (study, times) => {
          const svg = await open(study, 'animated-svg');
          for (const [state, time] of Object.entries(times)) {
            await svg.evaluate((root, t) => {
              root.pauseAnimations();
              root.setCurrentTime(t);
            }, time);
            const file = await capture(svg, study, state);
            const visible = await svg.evaluate(root => {
              const groups = [...root.querySelectorAll('[data-fps] > g')];
              return groups.filter(group => getComputedStyle(group).visibility === 'visible')
                .map(group => Array.from(group.querySelectorAll('circle')).map(circle =>
                  [circle.getAttribute('cx'), circle.getAttribute('cy'), circle.getAttribute('r')]));
            });
            assert.equal(visible.length, 1, file);
            evidence.browserChecks.push({ file, time, circles: visible[0] });
          }
        };
        await animated('physicslab-critical-angle', { 'animated-grazing': (opticsStop + .09) * 3 });
        await animated('physicslab-pendulum', { 'animated-before-wrap': 5.99, 'animated-after-wrap': 6.01 });
      }
    }
    await fs.writeFile(path.join(out, 'evidence.json'), JSON.stringify(evidence, null, 2) + '\n');
    verify(evidence.observations);
    assert.deepEqual(failures, []);
    console.log(`Captured ${evidence.captures.length} sampled screenshots and ${evidence.browserChecks.length} browser checks in offline Chromium ${evidence.chromium}`);
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
