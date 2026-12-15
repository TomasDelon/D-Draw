const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const examples={...require('../sdk/test-control-systems.cjs'),...require('../sdk/test-routed-wire.cjs')}
const path=require('node:path')
async function run(){
 const browser=await chromium.launch()
 try{
  await require('./study-sheet.cjs')(browser,'Controls',examples,{feedback:'Negative feedback',state:'State trajectory and poles',alias:'Aliased tones',filter:'Impulse and filter response',crossing:'Independent wire routes'},()=> 'static-svg')
  const page=await browser.newPage({offline:true})
  const url=file=>require('node:url').pathToFileURL(path.resolve('output/dd',file)).href
  await page.goto(url('Controls.html'))
  await page.screenshot({path:'output/dd/control.png',fullPage:true})
  for(const width of [365,940]){
   await page.setViewportSize({width,height:480})
   await page.goto(url('controls/feedback.svg'))
   assert.deepEqual(await page.locator('text').allTextContents(),['H','1'])
   await page.goto(url('controls/state.svg'))
   const z=page.locator('circle[data-object="Z"]')
   assert.equal(await z.count(),2)
   const a=await z.first().boundingBox(),b=await z.last().boundingBox()
   assert.ok(Math.abs(a.x-b.x)<.1&&a.y+a.height<b.y)
  }
  console.log('Both gain labels and conjugate poles rendered at two widths')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
