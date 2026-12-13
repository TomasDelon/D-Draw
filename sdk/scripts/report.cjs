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
const verified=require('./verify.cjs').check()
const git=(...args)=>execFileSync('git',args,{cwd:root,stdio:['ignore','pipe','ignore'],encoding:'utf8'}).trim()
let sourceCommit=null
try {
  if(!git('status','--porcelain','--','.')) sourceCommit=git('rev-parse','HEAD')
} catch { /* Unpacked source archives are identified by the SDK hash. */ }
const versionNumber=require('../package.json').version
const galleryFile=fs.readFileSync(path.join(root,'output/gallery/Math-Diagrams.html'))
const examples=load('gallery/examples/index')
const result = {version: versionNumber, sourceCommit, sourceSha256:verified.sourceSha256, node:verified.node,
  playwright:verified.playwright, standaloneBytes:examples.reduce((n,d)=>n+d.bytes,0),
  galleryBytes:galleryFile.length, gallerySha256:createHash('sha256').update(galleryFile).digest('hex'),
  staticComparisons, presetComparisons, batchEquivalent,
  originalLightBytes: Object.fromEntries(Object.entries(light).map(([id,d]) => [id,d.bytes])),
  browsers: {}}
for (const name of ['chromium','firefox','webkit']) {
  const components=load('components/browser')[name],hybrid=load('hybrid/browser')[name]
  const run = load('engines/'+name)
  for(const checks of [components,hybrid]){
    assert.equal(checks.version,run.version)
    assert(checks.passed && !checks.errors.length)
  }
  assert(hybrid.tests.length>=7 && !hybrid.requests.length)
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
  const qualification=load('qualification/'+name)
  assert.equal(qualification.version,version)
  assert(qualification.passed && !qualification.network.length && !qualification.errors.length)
  assert.deepEqual(qualification.cases.map(c=>[c.key,c.mode,c.states]),
    [['cubic','compiled',83],['shear','compiled',63],['binomial','direct',101]])
  assert(qualification.cases.every(c=>c.drag && c.history && c.keyboard && c.staticSubset && c.noScript))
  assert.equal(gallery[name].payloads,120)
  assert(summary.pointerToDomMs.samples>=100 && summary.pointerToDomMs.p95<=40)
  assert.equal(summary.compiledSVGs,104)
  assert.equal(summary.touchTaps,2)
  if(name==='chromium')assert.equal(summary.touchDrags,1)
  result.browsers[name] = {version, summary, components, hybrid, original: original[name], submissions, qualification, gallery: gallery[name], theme}
}
fs.mkdirSync(path.join(root,'evidence'), {recursive:true})
fs.writeFileSync(path.join(root,'evidence','v'+versionNumber+'.json'), JSON.stringify(result, null, 2)+'\n')
