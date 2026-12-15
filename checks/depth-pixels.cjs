// Independent raster check. No inspection of visibility flags or path order.
// The y axis projects to the right. Reversing elevation swaps which end
// of the slanted line is closer than z=0. Both samples project inside P.
const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const {chromium}=require('../sdk/node_modules/playwright')
;(async()=>{
 const b=await chromium.launch()
 try{
  const p=await b.newPage({offline:true})
  const results=[]
  for(const theme of ['light','dark'])for(const material of ['.faint','.glass','.shaded',''])for(const height of [.05,-.08])for(const angle of [90,-90,8,-8]){
   const source='A=dot(0,-1,'+(-height)+');B=dot(0,1,'+height+');P=plane(0,0,1,0,2);L=segment(A,B);show(P'+material+',L.highlight);orbitCamera(0,0,'+angle+')'
   const {artifact}=sdk.createRevision(source,{format:'static-svg',theme})
   const delta=await p.evaluate(async svg=>{
    const canvas=document.createElement('canvas')
    canvas.width=1280;canvas.height=760
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    const root=new DOMParser().parseFromString(svg,'image/svg+xml').documentElement
    async function pixels(){
     const im=new Image()
     im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(root))
     await im.decode()
     ctx.clearRect(0,0,1280,760)
     ctx.drawImage(im,0,0,1280,760)
     return ctx.getImageData(0,0,1280,760).data
    }
    const full=await pixels()
    root.querySelectorAll('[data-object="L"]').forEach(n=>n.remove())
    const bare=await pixels()
    return [-1,1].map(side=>{
     let sum=0
     for(let dx=28;dx<=72;dx++)for(let y=364;y<396;y++){
      const i=4*(y*1280+640+side*dx)
      for(let c=0;c<3;c++)sum+=Math.abs(full[i+c]-bare[i+c])
     }
     return sum
    })
   },artifact)
   const front=height*angle>0?1:0
   assert.ok(delta[front]>1000&&delta[front]>delta[1-front]*2,JSON.stringify({height,angle,theme,material,delta}))
   results.push(delta)
  }
  console.log(results.length+' independent raster depth checks passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
