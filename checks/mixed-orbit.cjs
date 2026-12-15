'use strict'
const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const source='model();P=graph(1,-2,2);G=graph(0,-1,1);A=dot(-.8,0,0);B=dot(.8,0,0);L=segment(A,B);show(P.shaded,G.glass,L);orbitCamera(0,0,90)'
;(async()=>{
 const b=await chromium.launch()
 try{
  for(const [width,theme] of [[365,'dark'],[800,'light']]){
   const page=await b.newPage({offline:true,viewport:{width,height:520}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   const {artifact}=sdk.createRevision(source,{format:'interactive-svg',theme})
   await page.goto('data:image/svg+xml;base64,'+Buffer.from(artifact).toString('base64'))
   const pose=()=>page.evaluate(async()=>{
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    const root=document.documentElement.cloneNode(true)
    root.querySelectorAll('script').forEach(n=>n.remove())
    const stage=root.querySelector('[data-stage]')
    const sides=['G','L'].map(id=>stage.querySelector('[data-object="'+id+'"][data-depth]')?.getAttribute('data-depth'))
    const paths=[...stage.querySelectorAll('[data-facet]')]
    const canvas=document.createElementNS('http://www.w3.org/1999/xhtml','canvas')
    canvas.width=640;canvas.height=380
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    async function pixels(){
     const im=new Image()
     im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(root))
     await im.decode()
     ctx.drawImage(im,0,0,640,380)
     return ctx.getImageData(269,139,102,102).data
    }
    const before=await pixels()
    stage.querySelectorAll('[data-object="G"]').forEach(n=>n.remove())
    const after=await pixels()
    let delta=0
    for(let i=0;i<before.length;i++)delta+=Math.abs(before[i]-after[i])
    return {sides,delta,count:paths.length}
   })
   const top=await pose()
   assert.deepEqual(top.sides,['rear','rear'])
   await page.mouse.move(width/2,430)
   await page.mouse.down()
   const times=[]
   for(let i=1;i<=30;i++){
    const start=performance.now()
    await page.mouse.move(width/2,430-Math.PI*105*i/30)
    times.push(performance.now()-start)
   }
   const bottom=await pose()
   await page.mouse.up()
   assert.deepEqual(await pose(),bottom)
   assert.deepEqual(bottom.sides,['front','front'])
   assert.equal(bottom.count,top.count)
   console.log(width,top,bottom,'dispatch p50/p95',times.sort((a,b)=>a-b)[14],times[28])
   assert(top.delta<bottom.delta*.05)
   await page.keyboard.press('Home')
   assert.deepEqual(await pose(),top)
   assert.deepEqual(errors,[])
   await page.close()
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
