const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const source=require('../sdk/test-derivation.cjs')
const fs=require('node:fs')
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  for(const [width,theme] of [[365,'light'],[960,'dark']]){
   const height=Math.ceil(width*456/640)
   await page.setViewportSize({width,height})
   for(const format of ['interactive-svg','animated-svg']){
    const rev=sdk.createRevision(source,{format,theme})
    const svg=sdk.shareRevision(rev.manifest,rev.artifact)
    const file='output/dd/derive-'+theme+'-'+format+'.svg'
    fs.writeFileSync(file,svg)
    await page.goto(require('node:url').pathToFileURL(require('node:path').resolve(file)).href)
    if(format==='animated-svg'){
     const observed=await page.evaluate(()=>{
      const svg=document.documentElement
      svg.pauseAnimations()
      return Array.from({length:49},(_,i)=>{
       svg.setCurrentTime(i/8)
       return [...svg.querySelectorAll('[data-equation]')].filter(el=>getComputedStyle(el).visibility==='visible').map(el=>Number(el.dataset.equation))
      })
     })
     for(const [i,row] of observed.entries())assert.deepEqual(row,[sdk.sampleDrawing(source,i/48).observations.derivation.index])
     continue
    }
    const row=()=>page.locator('[data-equation]:visible')
    const visible=()=>page.evaluate(()=>Array.from(document.querySelectorAll('[data-stage] [data-object]')).filter(n=>+getComputedStyle(n).opacity>.5).map(n=>n.dataset.object))
    for(const i of [0,1]){
     assert.equal(await row().getAttribute('data-equation'),String(i))
     for(const term of ['A','B','C']){
      const target=row().locator('[data-term="'+term+'"]')
      await target.click()
      assert.deepEqual(await visible(),[term])
      assert.equal(await target.getAttribute('aria-pressed'),'true')
      await target.focus()
      await page.keyboard.press('Escape')
      assert.equal((await visible()).length,3)
      await page.keyboard.press('Enter')
      assert.deepEqual(await visible(),[term])
     }
     await page.screenshot({path:'output/dd/derive-'+width+'-'+i+'.png'})
     if(!i)await row().locator('[data-next]').click()
     else await page.keyboard.press('ArrowLeft')
     assert.equal((await visible()).length,3)
    }
    assert.equal(await row().getAttribute('data-equation'),'0')
   }
  }
  assert.deepEqual(errors,[])
  console.log('12 linked selections by pointer and keyboard and 98 reversible stage samples passed')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
