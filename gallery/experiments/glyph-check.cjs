const {chromium}=require('../../sdk/node_modules/playwright')
const fs=require('node:fs'),sdk=require('../../sdk'),assert=require('node:assert/strict')
const {prefix,window:windowStudy,fragment,queue}=require('../rs1/live.cjs')
const read=name=>fs.readFileSync(__dirname+'/'+name+'.dd','utf8')
;(async()=>{
 const b=await chromium.launch()
 try{
  const p=await b.newPage()
  for(const [name,source] of Object.entries({prefix,windowStudy,fragment,queue,spring:read('spring'),balance:read('balance')})){
   const render=src=>sdk.generateDiagram(src,{theme:'dark',format:'static-svg'}).svg
   const plain=render(source.replace('shareGlyphs()','')),compact=render(source)
   const mismatch=await p.evaluate(async pair=>{
    const pixels=await Promise.all(pair.map(async svg=>{
     const image=new Image()
     image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
     await image.decode()
     const canvas=document.createElement('canvas')
     canvas.width=1200;canvas.height=680
     const ctx=canvas.getContext('2d')
     ctx.drawImage(image,0,0,1200,680)
     return ctx.getImageData(0,0,1200,680).data
    }))
    return pixels[0].reduce((n,value,i)=>n+(value!==pixels[1][i]),0)
   },[plain,compact])
   console.log(name,Buffer.byteLength(plain),Buffer.byteLength(compact),mismatch)
   assert.equal(mismatch,0)
  }
 }finally{await b.close()}
})()
