const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const {chromium}=require('../sdk/node_modules/playwright')
const input='cut(sphere(1),.6).linked.marker(0)'
;(async()=>{
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true,viewport:{width:716,height:360}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  for(const format of ['interactive-svg','animated-svg']){
   const revision=sdk.createRevision(input,{format})
   sdk.rebuildRevision(revision.manifest)
   await page.goto('data:image/svg+xml;base64,'+Buffer.from(revision.artifact).toString('base64'))
   const positions=()=>page.evaluate(()=>Array.from(document.querySelectorAll('[data-longitude]'),n=>[n.cx.animVal.value,n.cy.animVal.value]))
   if(format==='animated-svg'){
    await page.evaluate(()=>{const s=document.documentElement;s.pauseAnimations();s.setCurrentTime(1.5)})
    assert.ok(Math.abs((await positions())[1][0]-620)<.1)
    continue
   }
   const before=await positions()
   await page.mouse.move(644,180);await page.mouse.down();await page.mouse.move(548,84,{steps:5});await page.mouse.up()
   await page.waitForFunction(()=>+document.querySelector('[data-bearing]').getAttribute('cy')<85,null,{timeout:1500})
   const after=await positions()
   assert.notDeepEqual(before[0],after[0]);assert.deepEqual(after[1],[548,84])
   await page.keyboard.press('ArrowUp')
   await page.waitForFunction(()=>+document.querySelector('[data-bearing]').getAttribute('cy')>85,null,{timeout:1500})
   await page.keyboard.press('Home')
   await page.waitForFunction(()=>+document.querySelector('[data-bearing]').getAttribute('cx')===644,null,{timeout:1500})
   assert.deepEqual(before,await positions())
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
