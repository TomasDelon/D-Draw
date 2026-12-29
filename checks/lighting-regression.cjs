'use strict'
// Sample interiors away from antialiased edges. Compare against source-over
// arithmetic, including two independent masks and a translating light.
const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const sdk=require('../sdk')
const sample=sdk.compileSampler(`scene(300,200,1)
region=mask()
 rect(0,0,180,180,#ffffff)
 rect(10,10,20,20,#000000)
end()
aperture=mask()
 rect(0,0,180,180,#ffffff)
 rect(130,20,20,20,#000000)
end()
ramp=linear(0,0,1,0,stop(0,#000000),stop(1,#ffffff))
halo=radial(.5,.5,.5,stop(0,#ffffff),stop(1,#ffffff,0))
rect(0,0,300,200,#202020)
group(20+80*t,10,0,1,1)
 rect(12,12,160,40,#000000,none,0,.5)
 group(0,0,0,1,1,region)
  group(0,0,0,1,1,aperture)
   rect(0,0,160,40,ramp)
   circle(80,110,50,halo)
   circle(80,110,7,#ff0000)
  end()
 end()
end()`)
;(async()=>{
 const b=await chromium.launch()
 try{
  const p=await b.newPage({offline:true})
  for(const phase of [0,.25,.5,.75]){
   const pixels=await p.evaluate(async({svg,x})=>{
    const canvas=document.createElement('canvas')
    canvas.width=300;canvas.height=200
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    const img=new Image()
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
    await img.decode()
    ctx.drawImage(img,0,0,300,200)
    return [[20,20],[140,30],[40,20],[120,20],[166,50],[80,110],[105,110],[145,110]].map(([u,v])=>[...ctx.getImageData(x+u,10+v,1,1).data])
   },{svg:sample(phase).svg,x:20+80*phase})
   for(const [i,expected] of [16,16,65,192,16,[255,0,0],141,32].entries()){
    const color=Array.isArray(expected)?expected:[expected,expected,expected]
    // 8-bit gradient interpolation, opacity rounding and raster dithering.
    assert.equal(pixels[i][3],255)
    for(const [c,value] of color.entries())assert(Math.abs(pixels[i][c]-value)<=2,JSON.stringify({phase,i,color,pixel:pixels[i]}))
   }
  }
  console.log('32 pixel samples across nested masks, gradients, overlap and moving shadow')
 }finally{await b.close()}
})()
