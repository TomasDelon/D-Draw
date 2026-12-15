const assert=require('node:assert/strict')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const before=require(path.resolve(process.argv[2]))
const sources=require('../sdk/test-motion-preference.cjs')
const {PNG}=require('../sdk/node_modules/playwright-core/lib/utilsBundle.js')
const name=process.env.STUDIO_BROWSER||'chromium'
function compare(a,b){
 const ref=PNG.sync.read(a).data,test=PNG.sync.read(b).data
 let ink=0,miss=0
 for(let i=0;i<ref.length;i+=4){
  if(Math.abs(ref[i]-ref[0])>25)ink++
  if(Math.abs(ref[i]-test[i])>25)miss++
 }
 assert.ok(ink>100&&miss<ink*.1,JSON.stringify({ink,miss}))
}
async function run(){
 const browser=await require('../sdk/node_modules/playwright')[name].launch()
 try{
  const page=await browser.newPage({offline:true,reducedMotion:'reduce'})
  const studio=await browser.newPage({offline:true})
  if(name!=='webkit')await studio.goto(pathToFileURL(path.resolve('sdk/output/studio/index.html')).href)
  for(const source of sources){
   await page.emulateMedia({reducedMotion:'reduce'})
   console.log(name,source.slice(0,30))
   const options={format:'animated-svg',theme:'dark'}
   const now=sdk.createRevision(source,options),old=before.createRevision(source,options)
   assert.equal(sdk.rebuildRevision(old.manifest).artifact,old.artifact)
   if(name!=='webkit'){
    const compiled=await studio.evaluate(source=>window.dd.compile(source,'animated-svg','dark'),source)
    assert.ok(compiled.svg===now.artifact,'Studio and SDK differ')
    for(const [lib,r] of [[sdk,now],[before,old]]){
     const value=await studio.evaluate(text=>window.dd.recover(text),lib.shareRevision(r.manifest,r.artifact))
     assert.equal(value.revisionId,r.manifest.revisionId)
    }
   }
   const url=svg=>'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')
   const still=sdk.generateDiagram(source,{...options,format:'static-svg'}).svg
   const [w,h]=still.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/).slice(1).map(Number)
   await page.setViewportSize({width:Math.ceil(w),height:Math.ceil(h)})
   await page.goto(url(still))
   const reference=await page.screenshot()
   await page.goto(url(now.artifact))
   const frames=async()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
   for(const t of [0,2.4]){
    await page.evaluate(t=>document.documentElement.setCurrentTime(t),t)
    await frames()
    compare(reference,await page.screenshot())
   }
   await page.emulateMedia({reducedMotion:'no-preference'})
   await frames()
   assert.ok(await page.locator('[data-dd-motion]').isVisible())
   assert.ok(!await page.locator('[data-dd-still]').isVisible())
   await page.emulateMedia({reducedMotion:'reduce'})
   await page.goto('about:blank')
   const embed=async svg=>{
    await page.setContent('<body style="margin:0"><img width="'+w+'" height="'+h+'" src="'+url(svg)+'">')
    await page.evaluate(()=>document.images[0].decode())
    await frames()
    return page.screenshot()
   }
   const ref=await embed(still)
   const alt='Angle < 90° & height "h"'
   await page.setContent('<body style="margin:0">'+sdk.motionPicture(source,{theme:'dark',alt}))
   await page.evaluate(()=>document.images[0].decode())
   assert.equal(await page.locator('img').getAttribute('alt'),alt)
   const start=await page.screenshot()
   await page.waitForTimeout(330)
   const next=await page.screenshot()
   assert.ok(start.equals(next),'reduced-motion picture changed')
   compare(ref,next)
   await page.emulateMedia({reducedMotion:'no-preference'})
   await page.waitForFunction(()=>document.images[0].currentSrc===document.querySelector('source').srcset)
   await page.evaluate(()=>document.images[0].decode())
  }
  await page.emulateMedia({reducedMotion:'reduce'})
  const live=sdk.createRevision(sources[0],{format:'interactive-svg'})
  await page.goto('data:image/svg+xml;base64,'+Buffer.from(live.artifact).toString('base64'))
  const term=page.locator('[data-equation="0"] [data-term="A"]')
  await term.focus()
  await page.keyboard.press('Enter')
  assert.equal(await term.getAttribute('aria-pressed'),'true')
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.locator('[data-equation]:not([display="none"])').getAttribute('data-equation'),'1')
  console.log(name,'passed reduced-motion playback, embeds and keyboard access')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
