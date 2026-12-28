'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const {PNG}=require('../sdk/node_modules/playwright-core/lib/utilsBundle.js')
const assert=require('node:assert/strict'),sdk=require('../sdk')
;(async()=>{
 const b=await chromium.launch()
 try{
  const p=await b.newPage({offline:true,reducedMotion:'reduce',viewport:{width:640,height:500}})
  p.on('pageerror',e=>{throw e})
  const all=require('../gallery/worlds.cjs').entries()
  for(const id of ['world-black-hole','world-sun','world-earth']){
   const {source}=all.find(e=>e.id===id)
   const render=async(disable)=>{
    await p.goto('about:blank')
    const svg=sdk.generateDiagram(source,{format:'interactive-svg',theme:'dark'}).svg
    await p.setContent('<style>body{margin:0;background:#101010}svg{width:640px;height:500px}</style>'+(disable?svg.replaceAll('data-cache="','data-disabled="'):svg))
    if(!disable){
     assert(await p.locator('g[data-cache]').count()>0,'Missing cache on '+id)
     await ready()
    }
   }
   const ready=()=>p.waitForFunction(()=>[...document.querySelectorAll('g[data-cache]')].every(g=>g.style.display==='none'&&g.nextElementSibling?.localName==='image'),null,{timeout:6000})
   const snap=async()=>PNG.sync.read(await p.screenshot()).data
   const difference=(a,b)=>a.reduce((s,x,i)=>s+Math.abs(x-b[i]),0)/(a.length*.75)
   await render(true)
   const before=await snap()
   await render(false)
   const after=await snap(),error=difference(before,after)
   console.log(id,error.toFixed(2))
   assert(error<4)
   if(id==='world-black-hole'){
    const box=await p.locator('[data-control] circle').last().boundingBox()
    await p.mouse.move(box.x+box.width/2,box.y+box.height/2)
    await p.mouse.down();await p.mouse.move(box.x+box.width/2,box.y-50);await p.mouse.up()
    await p.waitForTimeout(300)
    await ready()
    assert(difference(after,await snap())>1)
   }
  }
 }finally{await b.close()}
})()
