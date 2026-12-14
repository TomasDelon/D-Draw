// Paired replay of the prior cycle's compilation, recovery and pointer workloads.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const { createHash } = require('node:crypto');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { gzipSync } = require('node:zlib');

const cases = [
  ['case-07', 'interactive'], ['case-47', 'animated'], ['case-47', 'interactive'],
  ['case-37', 'static'], ['altitude', 'interactive'], ['case-26', 'animated'],
];
const arms = ['reference', 'candidate'];
const freshProcess = `
  const sdk = require(process.argv[1]);
  sdk.createRevision(process.argv[2], { format: process.argv[3] });
`;

function summarize(samples) {
  const sorted = samples.slice().sort((a, b) => a - b);
  const quantile = p => sorted[Math.ceil(sorted.length * p) - 1];
  return { n: samples.length, median: quantile(.5), p95: quantile(.95), max: sorted.at(-1), samples };
}

function measure(operation, count, verify) {
  const samples = [];
  for (let i = 0; i < count; i++) {
    const start = performance.now();
    const result = operation();
    samples.push(performance.now() - start);
    verify?.(result);
  }
  return summarize(samples);
}

function size(svg) {
  return {
    bytes: Buffer.byteLength(svg),
    gzipBytes: gzipSync(svg).length,
    sha256: createHash('sha256').update(svg).digest('hex'),
  };
}

async function drag(page, svgPath, study) {
  await page.goto(pathToFileURL(svgPath).href);
  const handle = page.locator(study === 'case-47' ? '[data-plane]' : '[data-control]').first();
  const point = await handle.evaluate(element => {
    const { left, top, right, bottom } = element.getBoundingClientRect();
    if (!element.hasAttribute('data-plane')) return [(left + right) / 2, (top + bottom) / 2];
    for (let x = left; x < right; x += 5) {
      for (let y = top; y < bottom; y += 5) {
        if (document.elementFromPoint(x, y)?.hasAttribute('data-plane')) return [x, y];
      }
    }
    return null;
  });
  assert.ok(point, `Missing visible drag handle for ${study}`);
  const [x, y] = point;
  const state = () => handle.evaluate(element =>
    ['cx', 'cy', 'points', 'transform'].map(key => element.getAttribute(key)));
  const before = await state();
  await page.mouse.move(x, y);
  await page.mouse.down();
  try {
    await page.evaluate(() => {
      window.times = [];
      function record(time) {
        window.times.push(time);
        window.frame = requestAnimationFrame(record);
      }
      window.frame = requestAnimationFrame(record);
    });
    for (let i = 1; i <= 70; i++) {
      const delta = Math.sin(i / 70 * 2 * Math.PI);
      await page.mouse.move(x + delta * 60, y + delta * 85);
      if (i === 17) assert.notDeepEqual(await state(), before, `Drag did not move ${study}`);
    }
  } finally {
    await page.mouse.up();
  }
  const times = await page.evaluate(() => {
    cancelAnimationFrame(window.frame);
    return window.times;
  });
  assert.ok(times.length > 20, `Too few animation frames for ${study}`);
  return summarize(times.slice(4).map((time, i) => time - times[i + 3]));
}

async function run() {
  const args = process.argv.slice(2);
  assert.equal(args.length, 3,
    'Usage: node checks/geometry-performance.cjs <reference package dir> <candidate package dir> <output.json>');
  const [reference, candidate, output] = args.map(value => path.resolve(value));
  const packages = { reference, candidate };
  const sdks = { reference: require(reference), candidate: require(candidate) };
  const { readStudy } = require(path.join(reference, 'studies.cjs'));
  const { chromium } = require('../sdk/node_modules/playwright');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'ddraw-performance-'));
  let browser;
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
    const viewport = { width: 720, height: 540 };
    const page = await browser.newPage({ viewport, offline: true });
    const data = {
      host: { platform: process.platform, arch: process.arch, cpu: os.cpus()[0].model },
      node: process.version, browser: browser.version(), viewport, packages, trials: [],
    };
    for (let i = 0; i < 3; i++) {
      const order = i % 2 ? arms.slice().reverse() : arms.slice();
      const trial = { order, cases: [] };
      for (const [study, mode] of cases) {
        const source = readStudy(study);
        const format = mode + '-svg';
        const row = { study, format, source };
        for (const arm of order) {
          const sdk = sdks[arm];
          const create = () => sdk.createRevision(source, { format });
          const coldMs = measure(() =>
            execFileSync(process.execPath, ['-e', freshProcess, packages[arm], source, format]), 5);
          const initial = create();
          const warmMs = measure(create, 20, result => assert.deepEqual(result, initial));
          const shared = sdk.shareRevision(initial.manifest, initial.artifact);
          const recover = () => sdk.recoverRevision(shared);
          const verifyRecovery = result => assert.deepEqual(result, initial);
          verifyRecovery(recover());
          const recoveryMs = measure(recover, 20, verifyRecovery);
          const result = {
            coldMs, warmMs, recoveryMs, svg: size(initial.artifact), sharedSvg: size(shared),
          };
          if (mode === 'interactive') {
            const svgPath = path.join(temp, `${i}-${study}-${arm}.svg`);
            fs.writeFileSync(svgPath, initial.artifact);
            result.gestureFrameMs = await drag(page, svgPath, study);
          }
          row[arm] = result;
        }
        trial.cases.push(row);
      }
      data.trials.push(trial);
      console.error(`Completed trial ${i + 1} of 3 (${order.join(' then ')})`);
    }
    fs.mkdirSync(path.dirname(output), { recursive: true });
    fs.writeFileSync(output, JSON.stringify(data, null, 2) + '\n');
  } finally {
    try {
      await browser?.close();
    } finally {
      fs.rmSync(temp, { recursive: true, force: true });
    }
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
