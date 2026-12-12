// Summarize current local runs. Reject partial runs, missing engines and failed checks.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const {createHash}=require('node:crypto')
const root = path.resolve(__dirname, '..')
const load = p => JSON.parse(fs.readFileSync(path.join(root, 'output', p+'.json')))
const gallery = load('gallery/results')
const original = load('engine/browser')
const {staticComparisons, presetComparisons, batchEquivalent, light} = load('engine/engine')
assert.equal(staticComparisons, 8)
assert.equal(presetComparisons, 34)
assert(batchEquivalent)
const sourceCommit=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim()
const versionNumber=require('../package.json').version
const galleryFile=fs.readFileSync(path.join(root,'output/gallery/Math-Diagrams.html'))
const result = {version: versionNumber, sourceCommit, node: process.version,
  playwright:require('playwright/package.json').version,
  galleryBytes:galleryFile.length, gallerySha256:createHash('sha256').update(galleryFile).digest('hex'),
  staticComparisons, presetComparisons, batchEquivalent,
  originalLightBytes: Object.fromEntries(Object.entries(light).map(([id,d]) => [id,d.bytes])),
  browsers: {}}
for (const name of ['chromium','firefox','webkit']) {
  const run = load('engines/'+name)
  const trials = load('trials/'+name)
  const theme = load('theme/'+name)
  const {version, summary} = run
  assert(run.passed && !run.smoke && summary.passed === summary.total && summary.total >= 109)
  assert(trials.passed && trials.cases.length === 4 && trials.cases.every(c => c.passed))
  assert(gallery[name].checked === 120 && gallery[name].downloaded >= 3 && gallery[name].fallback)
  assert.equal(gallery[name].themeChanges,116)
  assert.equal(gallery[name].extraViewportChecks,320)
  assert.deepEqual(gallery[name].viewportSizes,['320x640','360x800','390x844','844x390'])
  assert(theme.passed && theme.documents.length===41 && theme.drag && theme.isolatedInstances===4 && !theme.errors.length && !theme.network.length)
  assert(!gallery[name].failure && !gallery[name].errors.length)
  assert(original[name].passed.length === 4 && !original[name].errors.length)
  for (const r of [trials, gallery[name], original[name], theme]) assert.equal(r.version, version)
  const submissions = trials.cases.map(({id,mode,sourceSha256,checkedStates,edgeCases,passed}) =>
    ({id,mode,sourceSha256,checkedStates,edgeCases,passed}))
  result.browsers[name] = {version, summary, original: original[name], submissions, gallery: gallery[name], theme}
}
fs.mkdirSync(path.join(root,'evidence'), {recursive:true})
fs.writeFileSync(path.join(root,'evidence','v'+versionNumber+'.json'), JSON.stringify(result, null, 2)+'\n')
