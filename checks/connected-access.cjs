const assert=require('node:assert/strict')
const path=require('node:path')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const before=require(path.resolve(process.argv[2]))
const {chromium}=require('../sdk/node_modules/playwright')
const {truss,divider,dfa,molecule}=require('../sdk/examples/verification/connected.json')
const {spatial}=require('../sdk/test-molecular-geometry.cjs')
async function run(){
 const browser=await chromium.launch()
 try{
  const studio=await browser.newPage({offline:true})
  await studio.goto(require('node:url').pathToFileURL(path.resolve('sdk/output/studio/index.html')).href)
  for(const [width,theme] of [[365,'light'],[960,'dark']]){
   const page=await browser.newPage({offline:true,hasTouch:true,viewport:{width,height:520}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   const cdp=await page.context().newCDPSession(page)
   const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
   const press=async key=>{await page.keyboard.press(key);await frame()}
   async function touch(type,x,y){
    await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:0}]})
    await frame()
   }
   const center=async selector=>{
    const b=await page.locator(selector).first().boundingBox()
    return [b.x+b.width/2,b.y+b.height/2]
   }
   async function open(source){
    const options={format:'interactive-svg',theme}
    const r=sdk.createRevision(source,options)
    const old=before.createRevision(source,options)
    assert.ok(sdk.rebuildRevision(old.manifest).artifact===old.artifact)
    const restored=await studio.evaluate(text=>window.dd.recover(text),before.shareRevision(old.manifest,old.artifact))
    assert.equal(restored.revisionId,old.manifest.revisionId)
    await page.goto('data:image/svg+xml;base64,'+Buffer.from(r.artifact).toString('base64'))
    const root=page.locator('svg').first()
    await root.focus()
    const size=()=>root.evaluate(s=>s.viewBox.baseVal.width)
    const prior=await size()
    await press('+')
    assert.ok(await size()<prior)
   }
   for(const source of [truss,divider]){
    await open(source)
    const pos=()=>center('[data-handle]')
    const [x,y]=await pos()
    await touch('touchStart',x,y)
    await touch('touchMove',x+width*.075,y-12)
    await touch('touchEnd')
    const [a,b]=await pos()
    assert.ok(Math.hypot(x-a,y-b)>2,source)
    await press('ArrowRight')
    const [u,v]=await pos()
    assert.ok(Math.hypot(a-u,b-v)>.05,source)
    await press('Home');await press('+')
    assert.deepEqual(await pos(),[x,y])
   }
   await open(dfa)
   const step=()=>page.locator('[data-step][display="inline"]').getAttribute('data-step')
   await page.touchscreen.tap(...await center('#graph-node-E'))
   assert.equal(await step(),'1')
   await press('ArrowRight');assert.equal(await step(),'2')
   await press('Home');assert.equal(await step(),'0')
   for(const source of [spatial,molecule]){
    await open(source)
    const keys=await page.locator('[data-key]').evaluateAll(nodes=>[...new Set(nodes.map(n=>n.dataset.key))])
    const selected=()=>page.locator('[data-selected="true"]').evaluateAll(nodes=>Array.from(new Set(nodes.map(n=>n.dataset.key))))
    const atom=keys.find(k=>k.startsWith('atom:'))
    await page.touchscreen.tap(...await center('[data-key="'+atom+'"]'))
    assert.deepEqual(await selected(),[atom])
    await press('Escape');assert.deepEqual(await selected(),[])
    for(const key of keys){
     await press(']')
     assert.deepEqual(await selected(),[key])
    }
    await press('[')
    assert.deepEqual(await selected(),[keys.at(-2)])
    if(source===spatial){
     const pos=()=>page.locator('[data-atom="0"]').getAttribute('transform')
     const original=await pos()
     const [x,y]=await center('[data-view="spatial"] rect')
     await touch('touchStart',x,y)
     await touch('touchMove',x-24,y-35)
     await touch('touchEnd')
     const dragged=await pos()
     assert.notEqual(dragged,original)
     await press('ArrowRight')
     assert.notEqual(await pos(),dragged)
     await press('Home')
     assert.equal(await pos(),original)
    }
   }
   assert.deepEqual(errors,[])
   console.log(width,'connected controls after zoom passed')
   await page.close()
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
