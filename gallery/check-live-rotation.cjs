'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const assert=require('node:assert/strict')
const {read}=require('./language.cjs')
const sdk=require('../sdk')
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true,viewport:{width:720,height:540}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  for(const [id,handle] of [['meshing-gears','B'],['slider-crank','A']]){
   const src=read(id)
   const {svg}=sdk.generateDiagram(src,{format:'interactive-svg'})
   const steps=+src.match(/cycle\((\d+)\)/)[1]
   await page.setContent(svg)
   const root=page.locator('svg').first()
   await root.focus()
   const check=async()=>root.evaluate(async(el,{id,handle})=>{
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    const point=name=>{
     const node=el.querySelector('circle[data-object="'+name+'"]')
     return [node.cx.baseVal.value,node.cy.baseVal.value]
    }
    const [x,y]=point('O'),[a,b]=point('A'),[c,d]=point('B')
    const r=Math.hypot(a-x,b-y)
    const active=el.querySelector('[data-handle]')?.dataset.object
    if(id==='slider-crank')return [active,a,b,Math.abs(d-y),Math.abs(Math.hypot(c-a,d-b)-2*r)]
    const [u,v]=point('P')
    const angle=Math.atan2(d-v,c-u)
    let worst=0
    for(const [name,count,pivot,rate,radius,amplitude,teeth] of [
     ['X',320,x,2,.992,.055,16],['Y',640,u,-1,1.992,-.055,32]
    ]){
     const path=el.querySelector('path[data-object="'+name+'"]')
     const coords=path.getAttribute('d').match(/-?\d+(?:\.\d+)?/g).map(Number)
     if(coords.length!==2*(count+1))throw Error('Outline resolution changed')
     for(let i=0;i<=count;i++){
      const t=2*Math.PI*i/count
      const length=(u-x)/3*(radius+amplitude*Math.cos(teeth*t))
      worst=Math.max(worst,Math.hypot(coords[i*2]-pivot-length*Math.cos(t+rate*angle),coords[i*2+1]-y+length*Math.sin(t+rate*angle)))
     }
    }
    return [active,c,d,Math.abs(r-(u-x)/3),worst]
   },{id,handle})
   const initial=await check()
   const box=await page.locator('[data-handle]').boundingBox()
   await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
   await page.mouse.down()
   await page.mouse.move(box.x-110,box.y-80,{steps:5})
   const dragged=await check()
   await page.mouse.up()
   assert.notDeepEqual(dragged,initial)
   assert.deepEqual(await check(),dragged)
   let worst=0
   for(const key of ['Home','ArrowRight','ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Home']){
    await page.keyboard.press(key)
    const pose=await check()
    if(key==='Home')assert.deepEqual(pose,initial)
    assert.equal(pose[0],handle)
    worst=Math.max(worst,...pose.slice(3),...dragged.slice(3))
   }
   assert(worst<.06,id+' '+worst)
   console.log(id,steps,'requested samples. Worst geometry error',worst)
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
