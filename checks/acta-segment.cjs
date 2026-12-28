'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const assert=require('node:assert/strict')
require('../sdk').rebuildRevision(require('./fixtures/acta/old-segment.json'))
const direct=require('node:fs').readFileSync(__dirname+'/fixtures/acta/segment.svg','utf8')
const compiled=require('../sdk').generateDiagram(require('./fixtures/acta/terra.json')[1],{format:'interactive-svg'}).svg
;(async()=>{
 const b=await chromium.launch()
 try{
  for(const svg of [direct,compiled]){
   const page=await b.newPage({viewport:{width:600,height:400},offline:true})
   page.on('pageerror',err=>{throw err})
   await page.setContent('<style>body{margin:0}body>svg{width:600px;height:400px}</style>'+svg)
   const tip=page.locator('#tip circle,[data-control] circle').first()
   await page.mouse.move(160,180)
   await page.mouse.down()
   for(const [x,want] of [[350,270],[50,100],[185,185]]){
    await page.mouse.move(x,180,{steps:4})
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
    const rect=await tip.boundingBox()
    assert(Math.abs(rect.x+rect.width/2-want)<.1)
    assert(Math.abs(rect.y+rect.height/2-180)<.1)
   }
   await page.mouse.up()
   await page.close()
  }
 }finally{await b.close()}
})()
