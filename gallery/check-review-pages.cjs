'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const assert=require('node:assert/strict')
const url=require('node:url').pathToFileURL(__dirname+'/../output/gallery/Review.html').href
const entries=require('./sources.json')
const {read}=require('./language.cjs')
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true,viewport:{width:980,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(5000)
  await page.goto(url)
  const cards=page.locator('article')
  for(let i=0;i<entries.length;i+=4){
   if(i)await page.keyboard.press('ArrowRight')
   await page.waitForFunction(id=>document.querySelector('article')?.row.id===id,entries[i].id)
   assert.equal(await cards.count(),Math.min(4,entries.length-i))
   assert.equal(await page.locator('h2:visible,header:visible,nav:visible').count(),0)
   await Promise.all(entries.slice(i,i+4).map(async({id,folder},j)=>{
    const card=cards.nth(j)
    assert.equal(await card.evaluate(c=>c.row.id),id)
    await card.frameLocator('iframe').locator('svg').first().waitFor()
    await card.locator('button').evaluate(b=>b.click())
    assert.equal(await card.locator('pre').textContent(),read(id,folder))
    await card.locator('button').evaluate(b=>b.click())
   }))
  }
  await page.keyboard.press('ArrowLeft')
  await page.waitForFunction(()=>document.querySelectorAll('article').length===4)
  await page.setViewportSize({width:375,height:720})
  await page.goto(url+'#1')
  await page.waitForFunction(id=>document.querySelector('article').row.id===id,entries[0].id)
  const boxes=await cards.evaluateAll(els=>els.map(c=>c.getBoundingClientRect().toJSON()))
  assert(boxes.every((b,i)=>b.left>=0&&b.right<=375&&(!i||b.top>=boxes[i-1].bottom)))
  assert.deepEqual(errors,[])
  console.log(entries.length,'review cards and source toggles passed')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
