import {mkdirSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const {extractComponent, composeConstruction} = require('./components.cjs');
const {createRevision} = require('./revision.cjs');

const source = createRevision(require('./examples/construction-altitudes.json'));
const component = extractComponent(source.manifest);
const scene = composeConstruction({
  schemaVersion: 1, kind: 'construction', id: 'twice', title: 'Shared base',
  viewport: {x: [-1, 5], y: [-1, 5]}
}, [
  {prefix: 'L', component},
  {prefix: 'R', component, bindings: {A: 'L_A', B: 'L_B'}}
]);
const {artifact} = createRevision(scene);
const url = 'https://math-diagrams.test/components.svg';

const results={};
for (const name of process.argv.length > 2 ? process.argv.slice(2) : ['chromium', 'firefox', 'webkit']) {
  const executablePath = process.env[name.toUpperCase() + '_PATH'];
  const browser = await pw[name].launch({headless: true, ...(executablePath ? {executablePath} : {})});
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', route => route.request().url() === url ?
      route.fulfill({contentType: 'image/svg+xml', body: artifact}) : route.abort());
    await page.goto(url);
    await page.waitForFunction(() => document.documentElement.mathDiagram ||
      document.documentElement.hasAttribute('data-md-error'), null, {timeout: 8000});
    const {initial, changed, themed, undone, preset} = await page.evaluate(() => {
      const api = document.documentElement.mathDiagram;
      if (!api) throw Error(document.documentElement.getAttribute('data-md-error'));
      const initial = api.snapshot().observations;
      const changed = api.setParameters({L_CX: 1.2, L_CY: 2.9, reveal: 'L_AB'}).observations;
      const themed = api.setTheme('dark');
      const undone = api.undo().observations;
      const preset = api.applyPreset('R Isosceles');
      return {initial, changed, themed, undone, preset};
    });
    assert.deepEqual(initial.points.R_Hc, changed.points.R_Hc);
    assert.notDeepEqual(initial.points.L_Hc, changed.points.L_Hc);
    assert.equal(themed.theme, 'dark');
    assert.equal(themed.parameters.reveal, 'L_AB');
    assert.deepEqual(changed, themed.observations);
    assert.deepEqual(initial, undone);
    assert.equal(preset.parameters.reveal, 'R_BC');
    assert.deepEqual(preset.observations.points.R_C, [2, 2.6]);
    assert.deepEqual(errors, []);
    results[name]={version:browser.version(),passed:true,errors};
    console.log('PASS live construction components', name, browser.version());
  } finally {
    await browser.close();
  }
}

const output=new URL('./output/components/',import.meta.url);
mkdirSync(output,{recursive:true});
writeFileSync(new URL('browser.json',output),JSON.stringify(results,null,2)+'\n');
