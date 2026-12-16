'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const sdk=require('../sdk')
const dir=path.join(__dirname,'../sdk/examples/verification/automata-tex')
const ids=fs.readdirSync(dir).filter(id=>id.endsWith('.dd')).sort().map(id=>id.slice(0,-3))
const src=ids.map(id=>fs.readFileSync(path.join(dir,id+'.dd'),'utf8').trim())
const out=path.resolve(__dirname,'../output/automata-tex')
fs.mkdirSync(out,{recursive:true})
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const cards=[]
let verified=0
for(const [i,input] of src.entries()){
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  if(format==='animated-svg'&&input.startsWith('graph()')&&!/(run|stack|nfa)\(/.test(input))continue
  const rev=sdk.createRevision(input,{format,theme:'dark'})
  const portable=sdk.shareRevision(rev.manifest,rev.artifact)
  const recovered=sdk.recoverRevision(portable)
  assert.equal(recovered.manifest.source.input,input)
  assert.ok(recovered.artifact===rev.artifact)
  verified++
  // Reduced-motion animation carries a second compiled SVG poster.
  for(const [,poster] of rev.artifact.matchAll(/<image [^>]+href="data:image\/svg\+xml,([^"]+)"/g))
    assert.doesNotMatch(decodeURIComponent(poster),/<text\b|<image\b|foreignObject/)
  assert.doesNotMatch(rev.artifact,/<text\b|<image\b(?! data-dd-still)|foreignObject/)
  if(format!=='interactive-svg')continue
  fs.writeFileSync(path.join(out,ids[i]+'.svg'),portable)
  cards.push(`<section><iframe title="Study ${ids[i]}" sandbox="allow-scripts" src="data:image/svg+xml;base64,${Buffer.from(portable).toString('base64')}"></iframe><pre hidden>${esc(input)}</pre><button aria-pressed="false" aria-label="Toggle D Draw source">&lt;/&gt;</button></section>`)
 }
}
fs.writeFileSync(path.join(out,'index.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Automata · Composition</title><style>
*{box-sizing:border-box}body{margin:0;padding:8px;background:#090a0b;color:#e6ebef}main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;max-width:1220px;margin:auto}
section{position:relative;aspect-ratio:540/346;border-radius:9px;overflow:hidden;background:#101113}
iframe,pre{position:absolute;inset:0;width:100%;height:100%;margin:0;border:0}
pre{overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;padding:35px 15px 15px;font:12px/1.6 monospace}
button{position:absolute;top:6px;right:6px;color:#b9c9d2;background:#101113;border:none;padding:7px;cursor:pointer;opacity:0}
section:hover button,button:focus-visible,button[aria-pressed=true]{opacity:1}
@media(hover:none){button{opacity:1}}@media(max-width:620px){main{grid-template-columns:1fr}}
</style><main>${cards.join('')}</main><script>
for(const b of document.querySelectorAll('button'))b.onclick=()=>{
 const [frame,pre]=b.parentElement.children
 frame.hidden=!frame.hidden;pre.hidden=!frame.hidden;b.setAttribute('aria-pressed',String(frame.hidden))
}
</script></html>`)
console.log({drawings:ids.length,verified})

async function verifyStudio(){
 const {chromium}=require('../sdk/node_modules/playwright')
 const {pathToFileURL}=require('node:url')
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await page.goto(pathToFileURL(path.resolve(__dirname,'../sdk/output/studio/index.html')).href)
  for(const input of src){
   const result=await page.evaluate(async input=>{
    const r=await window.dd.compile(input,'interactive-svg','dark')
    return {svg:r.svg,options:r.options,source:(await window.dd.recover(r.portable)).input}
   },input)
   assert.equal(input,result.source)
   assert.ok(sdk.createRevision(input,result.options).artifact===result.svg,input)
  }
  await page.goto(pathToFileURL(path.join(out,'index.html')).href)
  for(const width of [390,1080]){
   await page.setViewportSize({width,height:800})
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
   for(const [i,input] of src.entries()){
    const card=page.locator('section').nth(i)
    await card.hover()
    const button=card.locator('button')
    await button.click()
    assert.equal(await card.locator('pre').innerText(),input)
    await button.click()
    assert.ok(await card.locator('iframe').isVisible())
   }
  }
  assert.deepEqual(errors,[])
  console.log('Offline Studio, revision parity and mobile/desktop source toggles passed')
 }finally{await browser.close()}
}
if(process.argv.includes('--studio'))verifyStudio().catch(e=>{console.error(e);process.exitCode=1})
