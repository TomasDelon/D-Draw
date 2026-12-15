const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const source='model();box(-2,2,-2,2,-1,1,4);G=graph(0,-1,1);P=point(G,1,1);C=curve((1+t/2000)*cos(t),(1+t/2000)*sin(t),0,0,96*pi);show(G.wire,C,P);orbitCamera(0,360,35)'
;(async()=>{
 const b=await chromium.launch()
 try{
  for(const [width,theme] of [[365,'dark'],[800,'light']]){
   const page=await b.newPage({offline:true,viewport:{width,height:520}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   const {artifact}=sdk.createRevision(source,{format:'interactive-svg',theme})
   await page.goto('data:image/svg+xml;base64,'+Buffer.from(artifact).toString('base64'))
   const inspect=()=>page.evaluate(async()=>{
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    const object=n=>document.querySelector('[data-object="'+n+'"]')
    const p=object('P'),mesh=object('G').getAttribute('d'),curve=object('C').getAttribute('d')
    const vertices=[...mesh.matchAll(/[ML](-?[.\d]+) (-?[.\d]+)/g)]
    const x=p.cx.baseVal.value,y=p.cy.baseVal.value
    const [,cornerX,cornerY]=vertices.at(-2)
    return {x,y,delta:Math.hypot(x-cornerX,y-cornerY),faces:mesh.split('Z').length-1,
     count:curve.split('L').length,view:document.documentElement.getAttribute('viewBox')}
   })
   const initial=await inspect()
   assert.ok(initial.count>=3000)
   const check=async()=>{
    const s=await inspect()
    assert.equal(s.count,initial.count)
    assert.equal(s.faces,16)
    assert.ok(s.delta<.02,JSON.stringify(s))
    return s
   }
   await page.mouse.move(width/2,240)
   await page.mouse.down()
   assert.deepEqual(await check(),initial)
   await page.mouse.move(width/2-85,140,{steps:6})
   const dragged=await check()
   assert.notEqual(dragged.x,initial.x)
   await page.mouse.up()
   assert.deepEqual(await check(),dragged)
   await page.keyboard.press('Home')
   const circle=[]
   for(let j=0;j<24;j++){
    await page.keyboard.press('ArrowRight')
    const s=await check()
    circle.push(s.x+','+s.y)
   }
   assert.equal(new Set(circle).size,24)
   assert.deepEqual(await check(),initial)
   assert.deepEqual(errors,[])
   console.log(width+' px, '+initial.count+' curve points and 16 faces throughout drag, release and 24 camera positions')
   await page.close()
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
