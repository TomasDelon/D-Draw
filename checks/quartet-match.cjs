'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path'),assert=require('node:assert/strict')
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true,viewport:{width:720,height:540}})
  await page.addInitScript(()=>{
   let t=0,next
   performance.now=()=>t
   window.requestAnimationFrame=f=>{next=f;return 1}
   window.pose=()=>{
    next?.(t)
    const result=document.documentElement.cloneNode(true)
    // A cloned canvas has no pixels. Snapshot the live layer at its actual
    // resolution so the comparison exercises the accelerated paint as seen.
    const live=document.querySelectorAll('foreignObject canvas')
    result.querySelectorAll('foreignObject canvas').forEach((canvas,i)=>{
     const box=canvas.parentNode,img=document.createElementNS(result.namespaceURI,'image')
     for(const key of ['width','height'])img.setAttribute(key,box.getAttribute(key))
     img.setAttribute('href',live[i].toDataURL())
     box.replaceWith(img)
    })
    result.querySelectorAll('script,metadata').forEach(e=>e.remove())
    return new XMLSerializer().serializeToString(result)
   }
   window.step=()=>{t+=50}
  })
  const rows=require('../gallery/full.cjs').inventory()
  for(const id of ['lorenz','caustic','disk','membrane','field']){
   const entry=rows.find(r=>r.id===(id==='field'?'studio-physicslab-saddle-flow':'scene-'+id))
   const compiled=require('../sdk').generateDiagram(entry.source,{theme:'dark',format:'interactive-svg'}).svg
   const ref=id==='field'?'03-field':'04-'+id
   for(const w of [360,720]){
   await page.setViewportSize({width:w,height:w*.75})
   const frames=[]
   for(const file of ['gallery/prototypes/'+ref+'.svg',null]){
    await page.goto(file?pathToFileURL(path.resolve(__dirname,'..',file)).href:'data:image/svg+xml;base64,'+Buffer.from(compiled).toString('base64'))
    frames.push(await page.evaluate(()=>{
     const still=window.pose()
     for(let i=0;i<15;i++){window.step();window.pose()}
     return [still,window.pose()]
    }))
   }
   for(let i=0;i<2;i++){
    const metrics=await page.evaluate(async({w,svgs,id})=>{
     const h=id==='field'?Math.round(w*530/760):w*.75,canvas=document.createElementNS('http://www.w3.org/1999/xhtml','canvas')
     canvas.width=w;canvas.height=h
     const ctx=canvas.getContext('2d',{willReadFrequently:true})
     const pixels=[]
     for(const svg of svgs){
      const image=new Image()
      image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
      await image.decode()
      ctx.fillStyle='#101113';ctx.fillRect(0,0,w,h);ctx.drawImage(image,0,0,w,h)
      pixels.push(ctx.getImageData(0,0,w,h).data)
     }
     let total=0,strong=0
     for(let j=0;j<pixels[0].length;j+=4){
      const delta=Math.max(...[0,1,2].map(k=>Math.abs(pixels[0][j+k]-pixels[1][j+k])))
      total+=delta;if(delta>24)strong++
     }
     return {mean:total/(w*h),strong:strong/(w*h)}
    },{w,id,svgs:frames.map(f=>f[i])})
    console.log(id,w,i*.75,metrics)
    assert.ok(metrics.mean<1&&metrics.strong<.01,id+' raster mismatch')
   }
   }
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
