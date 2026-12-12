// Verify a live theme change against an independent cold start in the target theme.
// Run node test-theme.mjs [chromium firefox webkit] with Playwright installed.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'

const require = createRequire(import.meta.url)
const {generateDiagram, listDiagrams, renderInlinePage} = require('./index.cjs')
const playwright = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const engines = process.argv.slice(2)
if (!engines.length) engines.push('chromium','firefox','webkit')
for (const name of engines) assert(['chromium','firefox','webkit'].includes(name))
const dir = new URL('./output/theme/', import.meta.url)
mkdirSync(dir,{recursive:true})

const catalog = listDiagrams()
assert.equal(catalog.length,28)
const specs = ['cubic-tangent','sine-secant','secant-configured','projection-configured',
  'construction-inversion','construction-altitudes','construction-affine','sphere-section']
const palette = {
  light:{paper:'#fff7ed',ink:'#29162f',primary:'#8d2974',secondary:'#216439',tertiary:'#b14320'},
  dark:{paper:'#081523',ink:'#fff5ec',primary:'#d56a87',secondary:'#8fccab',tertiary:'#f1ca59'}
}
function fixtures(folder) {
  function save(file,bytes) {
    const path = join(folder,file)
    writeFileSync(path,bytes)
    return pathToFileURL(path).href
  }
  const docs = []
  function add(input,key,presets,profile={}) {
    const doc = {key,preset:presets.at(-1)}
    for (const theme of ['light','dark']) {
      const result = generateDiagram(input,{mode:'compiled',theme,profile})
      assert.match(result.svg,/DecompressionStream/)
      doc[theme] = save(key+'-'+theme+'.svg',result.svg)
    }
    docs.push(doc)
  }
  for (const {id,presets} of catalog) add(id,id,presets)
  for (const key of specs) {
    const spec = require('./examples/'+key+'.json')
    add(spec,key,(spec.presets??[]).map(p=>p.name),{palette})
  }
  // The light build must include the opposite theme even if it alone was customized.
  for (const {id,presets} of catalog.filter(d=>d.native || d.id==='intersections')) {
    add(id,id+'-dark-only',presets,{palette:{dark:palette.dark}})
  }
  const inline = save('inline.html',renderInlinePage(['turn','turn','vector','vector'],{profile:{palette}}).html)
  return {docs,inline}
}

async function open(page,url) {
  await page.goto(url)
  await page.waitForFunction(()=>document.documentElement.mathDiagram || document.documentElement.hasAttribute('data-md-error'))
  const error = await page.evaluate(()=>document.documentElement.getAttribute('data-md-error'))
  assert.equal(error,null)
}

// Executed in the SVG document. Compare all drawing colors (including sphere shading)
// separately from the equation row so a recolored background cannot mask stale artwork.
function exercise({preset,switchTheme}) {
  const root = document.documentElement, api = root.mathDiagram
  const check = (ok,msg)=>{if(!ok)throw Error(msg)}
  const same = (a,b,msg)=>check(JSON.stringify(a)===JSON.stringify(b),msg)
  const rejected = (cmd,msg)=>{
    let threw=false
    try {cmd()} catch {threw=true}
    check(threw,msg)
  }
  function paint(node) {
    const colors = new Set()
    for (const el of node.querySelectorAll('[color],[fill],[stroke]')) {
      if (el.closest('[data-md-exiting]')) continue
      for(const attr of ['stroke','fill','color']) {
        const value = el.getAttribute(attr)
        if (value?.startsWith('#')) colors.add(value.toLowerCase())
      }
    }
    return [...colors].sort()
  }
  function inspect(theme) {
    check(root.dataset.theme===theme && api.snapshot().theme===theme,'Incorrect theme')
    check(root.mathDiagram===api,'Replaced instance')
    const artwork = paint(root.querySelector('#md-art,#canvas'))
    check(artwork.length>0,'Empty artwork')
    const xml = api.exportSVG()
    const parsed = new DOMParser().parseFromString(xml,'image/svg+xml')
    check(!parsed.querySelector('parsererror,script,[data-md-exiting]') && !/NaN|Infinity/.test(xml),'Invalid static export')
    return {artwork,readout:paint(root.querySelector('#md-readout')),exported:paint(parsed)}
  }
  if (preset) api.applyPreset(preset)
  const edited = api.snapshot()
  const zoomed = api.zoomIn()
  check(zoomed.viewport.zoom>1,'Zoom did not take effect')
  const next = api.zoomIn()
  same(api.undo(),zoomed,'Incorrect undo before theme switch')
  const stack = api.historyState()
  check(stack.undo>=1 && stack.redo>=1,'Expected undo and redo history')
  if (!switchTheme) return inspect('dark')
  const start = inspect('light')
  const dark = {...zoomed,theme:'dark'}
  for (const value of [undefined,null,true,0,{},['dark'],'auto','DARK','sepia']) {
    rejected(()=>api.setTheme(value),'Accepted invalid theme '+String(value))
  }
  same(api.snapshot(),zoomed,'Rejected input changed state')
  same(api.setTheme('dark'),dark,'Theme operation did not return the expected state')
  same(api.snapshot(),dark,'Theme change mutated parameters, observations or viewport')
  same(api.setTheme('dark'),dark,'Repeated theme change mutated state')
  same(api.historyState(),stack,'Theme change modified history')
  const target = inspect('dark')
  check(JSON.stringify(start.artwork)!==JSON.stringify(target.artwork),'Live drawing colors did not change')
  check(JSON.stringify(start.exported)!==JSON.stringify(target.exported),'Export colors did not change')
  same(api.redo(),{...next,theme:'dark'},'Lost redo or restored old theme')
  same(api.undo(),dark,'Lost zoom after redo')
  same(api.undo(),{...edited,theme:'dark'},'Lost state before zoom')
  same(api.redo(),dark,'Redo after theme change failed')
  same(api.setTheme('light'),zoomed,'Return to light lost state')
  same(api.historyState(),stack,'Round trip modified history')
  same(inspect('light'),start,'Return to light lost colors')
  api.destroy()
  rejected(()=>api.setTheme('dark'),'Destroyed instance accepted a theme change')
  return target
}

async function drag(page,url) {
  await open(page,url)
  const {x,y,before} = await page.evaluate(()=>{
    const n = document.querySelector('#canvas .halo[data-link="center"]')
    const p = new DOMPoint(+n.getAttribute('cx'),+n.getAttribute('cy')).matrixTransform(n.getScreenCTM())
    return {x:p.x,y:p.y,before:document.documentElement.mathDiagram.snapshot()}
  })
  await page.mouse.move(x,y)
  await page.mouse.down()
  try {
    await page.mouse.move(x-60,y,{steps:6})
    assert(await page.evaluate(()=>{
      const api=document.documentElement.mathDiagram
      try {api.setTheme('dark');return false} catch {return api.snapshot().theme==='light'}
    }),'Changing the theme mid-gesture should leave the pending drag intact')
  } finally {await page.mouse.up()}
  const {moved,dark,undo,redo} = await page.evaluate(()=>{
    const api = document.documentElement.mathDiagram
    return {moved:api.snapshot(),dark:api.setTheme('dark'),undo:api.undo(),redo:api.redo()}
  })
  assert(moved.parameters.d<before.parameters.d,'Pointer drag did not move the circle')
  assert.deepEqual(dark,{...moved,theme:'dark'})
  assert.deepEqual(undo,{...before,theme:'dark'})
  assert.deepEqual(redo,dark)
}

async function isolation(page,url) {
  await page.goto(url)
  const {initial,changed,originals} = await page.evaluate(()=>{
    const views = window.diagrams
    const states = ()=>views.map(d=>({state:d.api.snapshot(),history:d.api.historyState(),svg:d.api.exportSVG()}))
    const initial = states()
    for (const i of [0,2]) views[i].api.setTheme('dark')
    const changed = states()
    for (const i of [0,2]) views[i].destroy()
    return {initial,changed,originals:[views[1].api.snapshot(),views[3].api.snapshot()]}
  })
  for (const i of [0,2]) {
    assert.deepEqual(changed[i].state,{...initial[i].state,theme:'dark'})
    assert(changed[i].svg.includes(palette.dark.paper))
    assert.deepEqual(changed[i+1],initial[i+1])
    assert.deepEqual(originals[i/2],initial[i+1].state)
  }
}

async function run(name,{docs,inline}) {
  const report = {engine:name,passed:false,documents:[],errors:[],network:[]}
  let browser
  try {
    const executablePath = process.env[name.toUpperCase()+'_PATH']
    browser = await playwright[name].launch({headless:true,...(executablePath?{executablePath}:{})})
    report.version = browser.version()
    const page = await browser.newPage({reducedMotion:'reduce',viewport:{width:940,height:700}})
    page.setDefaultTimeout(5500)
    page.on('pageerror',e=>report.errors.push(e.message))
    await page.route(/^https?:/i,r=>{report.network.push(r.request().url());return r.abort()})
    for (const doc of docs) {
      try {
        await open(page,doc.dark)
        const reference = await page.evaluate(exercise,{preset:doc.preset,switchTheme:false})
        await open(page,doc.light)
        const switched = await page.evaluate(exercise,{preset:doc.preset,switchTheme:true})
        for (const part of ['artwork','readout','exported']) {
          assert.deepEqual(switched[part],reference[part],doc.key+' '+part+' disagrees with fresh dark build')
        }
        report.documents.push(doc.key)
      } catch(e) {
        report.errors.push(doc.key+': '+String(e.message).slice(0,350))
      }
    }
    await drag(page,docs.find(d=>d.key==='intersections').light)
    report.drag = true
    await isolation(page,inline)
    report.isolatedInstances = 4
    report.passed = !report.network.length && !report.errors.length && report.documents.length===docs.length
  } catch(e) {
    report.errors.push(String(e.stack||e).slice(0,600))
  } finally {
    await browser?.close()
    writeFileSync(new URL(name+'.json',dir),JSON.stringify(report,null,2)+'\n')
  }
  console.log(name,report.documents.length+'/'+docs.length,'theme checks',report.passed?'passed':report.errors.slice(0,6))
  if(!report.passed)process.exitCode=1
}

const temp = mkdtempSync(join(tmpdir(),'md-theme-'))
try {
  const cases = fixtures(temp)
  for (const name of engines) await run(name,cases)
} finally {rmSync(temp,{recursive:true,force:true})}
