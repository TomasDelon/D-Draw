'use strict'
const fs=require('node:fs'),sdk=require('../sdk'),assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
async function run(){
 const browser=await chromium.launch()
 try{
  for(const [id,file,seconds,times,initial] of [
   ['fire','01-fire',12,[0,1.3,4,8.7]],
   ['salts','01b-salts',17.4,[.65,1.16,1.84,2.7,4.2,7.56,13.7,17.2]],
   ['tank','02-tank',4.6,[0,.09,.18,.34,.59,.78],.41],
   ['drop','02-drop',2.8,[0,.12,.133,.16,.29,.343,.56,.882,.883,.94],.657],
   ['press','02-press',5,[0,.19,.32,.5,.69,.83],.31],
   ['flow','02-flow',6,[0,.08,.23,.47,.68,.97],0]]){
   const src=fs.readFileSync(path.resolve(__dirname,'../sdk/examples/scenes/'+id+'.dd'),'utf8')
   const water=initial!==undefined,height=water?440:470
   const limit=id==='fire'?72:28
   const page=await browser.newPage({offline:true,viewport:{width:640,height}})
   await page.addInitScript(water=>{window.requestAnimationFrame=f=>window.tick=f;performance.now=()=>water?0:650},water)
   await page.goto(pathToFileURL(path.resolve(__dirname,'../gallery/prototypes/'+file+'.svg')).href)
   for(const wind of water?[0]:[0,-limit,limit]){
    const sample=sdk.compileSampler(src.replace('wind=drag(0,','wind=drag('+wind+','))
    if(wind){
     await page.reload()
     await page.evaluate(()=>window.tick(650))
     await page.mouse.move(320,210)
     await page.mouse.down()
     await page.mouse.move(320+wind*2,210)
     await page.mouse.up()
    }
   for(const time of times){
    const compiled=sample(water?(time+initial)%1:time/seconds).svg
    const result=await page.evaluate(async({compiled,time,height})=>{
     window.tick(time*1000)
     const root=document.documentElement.cloneNode(true)
     root.querySelector('script').remove()
     const canvas=document.createElementNS('http://www.w3.org/1999/xhtml','canvas')
     const ctx=canvas.getContext('2d',{willReadFrequently:true})
     canvas.width=640;canvas.height=height
     async function pixels(svg){
      const image=new Image()
      image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
      await image.decode()
      ctx.fillStyle='#101113';ctx.fillRect(0,0,640,height)
      ctx.drawImage(image,0,0)
      return ctx.getImageData(0,0,640,height).data
     }
     const a=await pixels(new XMLSerializer().serializeToString(root)),b=await pixels(compiled)
     const bins={};let changed=0,strong=0,total=0,max=0
     for(let i=0;i<a.length;i+=4){
      const d=Math.max(...[0,1,2].map(k=>Math.abs(a[i+k]-b[i+k])))
      total+=d;if(d)changed++;if(d>8){strong++;const key=Math.floor(i/4%640/20)+','+Math.floor(i/2560/20);bins[key]=(bins[key]||0)+1};max=Math.max(max,d)
     }
     return {changed,strong,total,max,where:Object.entries(bins).sort((a,b)=>b[1]-a[1]).slice(0,4).join('|')}
    },{compiled,time:water?time*seconds:time,height})
    assert.equal(result.changed,0,id+' at '+time+' (wind '+wind+') '+JSON.stringify(result))

   }
   }
   console.log(id, times.length*(water?1:3),'exact raster matches')
   await page.close()
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
