'use strict'
const {test}=require('node:test')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const sdk=require('../sdk')
const assert=require('node:assert/strict')
const {PNG}=require('../sdk/node_modules/playwright-core/lib/utilsBundle.js')
const {priorPosterOrigin}=require('../sdk/generation.cjs')
const browserName=process.env.STUDIO_BROWSER||'chromium'
test('a centered non-zero viewBox has the same reduced-motion crop as the still in '+browserName,async()=>{
 const browser=await require('../sdk/node_modules/playwright')[browserName].launch()
 try{
  const page=await browser.newPage({offline:true,reducedMotion:'reduce'})
  const studio=await browser.newPage({offline:true})
  const checkStudio=browserName!=='webkit'
  if(checkStudio)await studio.goto(pathToFileURL(path.resolve('sdk/output/studio/index.html')).href)
  for(const input of ['cut(cylinder(1.5),0)','cut(paraboloid(2),0).radius','cut(sphere(4),1)']){
   const options={format:'animated-svg',theme:'dark'}
   const now=sdk.createRevision(input,options)
   const then=sdk.createRevision(input,options,{generateDiagram:priorPosterOrigin})
   if(checkStudio){
    const generated=await studio.evaluate(async s=>(await window.dd.compile(s,'animated-svg','dark')).svg,input)
    assert.ok(generated===now.artifact,'Studio disagrees with SDK')
    for(const r of [then,now]){
     const id=await studio.evaluate(async text=>(await window.dd.recover(text)).revisionId,sdk.shareRevision(r.manifest,r.artifact))
     assert.equal(id,r.manifest.revisionId)
    }
   }
   for(const [width,height] of [[370,370],[588,360],[315,456]]){
    const paint=async svg=>{
     const src='data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')
     await page.setViewportSize({width,height})
     await page.goto(src)
     await page.evaluate(()=>document.documentElement.style.backgroundColor='#101010')
     if(svg.includes('data-dd-still'))await page.locator('[data-dd-still]').waitFor({state:'visible'})
     await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
     return PNG.sync.read(await page.screenshot()).data
    }
    const a=await paint(sdk.generateDiagram(input,{...options,format:'static-svg'}).svg)
    const b=await paint(now.artifact)
    // At odd widths Firefox snaps nested image origins to the nearest
    // pixel. Compare both silhouettes within that pixel and compare their
    // extents independently, so clipping is always a failure.
    function silhouette(src,dst){
     let ink=0,miss=0,left=width,right=0,top=height,bottom=0
     for(let i=0;i<src.length;i+=4){
      if(Math.abs(src[i]-src[0])<=25)continue
      ink++
      const x=i/4%width,y=Math.floor(i/4/width)
      left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom)
      if(![-width,0,width].some(row=>[-1,0,1].some(dx=>Math.abs(dst[i+4*(row+dx)]-dst[0])>20)))miss++
     }
     assert.ok(ink>100&&miss<ink*.01,JSON.stringify({input,width,height,ink,miss}))
     return [left,right,top,bottom]
    }
    const original=silhouette(a,b),poster=silhouette(b,a)
    assert.ok(original.every((n,i)=>Math.abs(n-poster[i])<=1),JSON.stringify({input,width,height,original,poster}))
   }
  }
 }finally{await browser.close()}
})
