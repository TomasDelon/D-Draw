'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const dir=path.resolve(process.argv[2]||'output/gallery/site')
;(async()=>{
 const b=await chromium.launch()
 try{
  const p=await b.newPage({viewport:{width:1440,height:940}})
  const errors=[],requested=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('https://atlas.test/**',async route=>{
   const name=new URL(route.request().url()).pathname.slice(1)||'index.html'
   requested.push(name)
   await route.fulfill({path:path.join(dir,name)})
  })
  await p.goto('https://atlas.test/#gallery',{waitUntil:'domcontentloaded'})
  await p.frameLocator('iframe').first().locator('svg').first().waitFor()
  const start=await p.evaluate(()=>({first:Math.round(performance.now()),nodes:document.querySelectorAll('*').length}))
  await p.waitForTimeout(500)
  const scroll=await p.evaluate(async()=>{
   let peak=0,last=performance.now(),gaps=[]
   for(let i=0;i<65;i++){
    await new Promise(requestAnimationFrame)
    const time=performance.now()
    gaps.push(time-last);last=time
    window.scrollBy(0,89)
    peak=Math.max(peak,document.querySelectorAll('iframe').length)
   }
   return {peak,p95:Math.round(gaps.sort((a,b)=>a-b)[61]),ms:Math.round(gaps.reduce((a,b)=>a+b,0))}
  })
  await p.waitForTimeout(800)
  const count=requested.length
  await p.evaluate(()=>scrollTo(0,0))
  await p.frameLocator('article:first-child iframe').first().locator('svg').first().waitFor()
  await p.waitForTimeout(300)
  if(!process.argv[2]){
   assert.equal(requested.length,count,'return trip should reuse decoded drawings')
   assert.equal(await p.locator('figure img').count(),0)
  }
  const all=await p.evaluate(()=>{
   const t=performance.now()
   document.querySelector('[data-edition=all]').click()
   return {allMs:Math.round(performance.now()-t),allNodes:document.querySelectorAll('*').length}
  })
  await p.locator('input').fill('scene-salts')
  await p.frameLocator('iframe').locator('svg').first().waitFor()
  console.log({bytes:fs.statSync(dir+'/index.html').size,...start,...scroll,...all,requests:requested.length})
  assert.deepEqual(errors,[])
  if(!process.argv[2]){
   assert(!requested.some(x=>x.startsWith('compiler-')))
   assert(start.nodes<2500&&all.allNodes<7500&&scroll.peak<18)
   assert(fs.statSync(dir+'/index.html').size<950000)
   await p.locator('article').hover()
   await p.locator('.tools button').click()
   await p.locator('.edit').click()
   await p.locator('textarea').press('Control+Enter')
   await p.waitForFunction(()=>document.querySelector('.export:enabled'))
   assert.equal(requested.filter(x=>x.startsWith('compiler-')).length,1)
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
