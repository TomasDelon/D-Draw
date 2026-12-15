const {chromium}=require('../sdk/node_modules/playwright')
const assert=require('node:assert/strict')
const changing=require('../sdk/examples/verification/changing-scenes.json')
const examples={...changing,...require('../sdk/examples/verification/composition.json')}
;(async()=>{
 const b=await chromium.launch()
 try{
  const p=await b.newPage({offline:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve(process.env.DDRAW_OUT||'output/composition','Composition.html')).href)
  for(const width of [365,900]){
   await p.setViewportSize({width,height:720})
   for(const name of Object.keys(examples)){
    const el=p.locator('iframe[title="'+name+'"]')
    const frame=await (await el.elementHandle()).contentFrame()
    assert.ok(await frame.locator('svg path,svg circle').count(),name)
    assert.equal(await frame.locator('parsererror').count(),0)
    const box=await el.boundingBox()
    assert.ok(box.width<=width)
   }
  }
  assert.deepEqual(errors,[])
  console.log('Offline embedded SVGs loaded at both widths')
 }finally{await b.close()}
})()
