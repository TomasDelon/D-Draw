'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const fs=require('node:fs'),assert=require('node:assert/strict'),sdk=require('../sdk')
const cases=['execution/balanced','execution/processor','execution/race','constraints/pressure','methods/pca','methods/singular-values','systems/merge','systems/pointer','methods/lagrange','methods/descent','systems/packet']
;(async()=>{
 const b=await chromium.launch()
 try{
  for(const width of [365,720]){
   const p=await b.newPage({offline:true,reducedMotion:'reduce',viewport:{width,height:500}})
   const errors=[]
   p.on('pageerror',err=>errors.push(err.message))
   for(const name of cases){
    const src=fs.readFileSync(__dirname+'/../sdk/examples/worlds/'+name+'.dd','utf8')
    const {svg}=sdk.generateDiagram(src,{format:'interactive-svg',theme:'dark'})
    await p.goto('about:blank')
    await p.setContent('<style>body{margin:0}svg{width:100%;height:500px;display:block}</style>'+svg)
    const control=p.locator('[data-control]').first()
    const value=async()=>Number(await control.getAttribute('aria-valuenow'))
    const before=await value(),axis=await control.getAttribute('data-axis')
    const box=await control.locator('circle,rect').last().boundingBox()
    const x=box.x+box.width/2,y=box.y+box.height/2
    await p.mouse.move(x,y)
    await p.mouse.down()
    const horizontal=axis==='steps'?Number(await control.getAttribute('data-dx'))!==0:axis==='x'
    const shift=axis==='steps' ? -.24 : horizontal ? .22 : .09
    await p.mouse.move(x+(horizontal?width*shift:0),y+(horizontal?0:width*shift),{steps:5})
    await p.mouse.up()
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
    const after=await value()
    assert.notEqual(after,before,name+' did not move at '+width)
    assert(after>=Number(await control.getAttribute('aria-valuemin'))&&after<=Number(await control.getAttribute('aria-valuemax')))
    assert.deepEqual(errors,[])
    console.log(width,name,before,after)
   }
   await p.close()
  }
 }finally{await b.close()}
})()
