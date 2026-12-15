const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const source=require('../sdk/test-independent.cjs')
const {chromium}=require('../sdk/node_modules/playwright')
;(async()=>{
 const b=await chromium.launch()
 try{
  for(const [width,theme] of [[365,'light'],[800,'dark']]){
   const page=await b.newPage({offline:true,viewport:{width,height:520}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   const r=sdk.createRevision(source,{format:'interactive-svg',theme})
   await page.setContent('<style>body{margin:0}svg{width:100%}</style>'+r.artifact)
   const pos=n=>page.locator('circle[data-object="'+n+'"]').first().evaluate(e=>{
    const b=e.getBoundingClientRect()
    return [b.x+b.width/2,b.y+b.height/2]
   })
   const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
   const O=await pos('O'),P=await pos('P'),Q=await pos('Q')
   const radius=(a)=>Math.hypot(a[0]-O[0],a[1]-O[1])
   const scale=radius(Q)/4
   const near=(a,b)=>assert.ok(Math.abs(a-b)<.08,JSON.stringify({a,b,errors}))
   await page.mouse.move(...Q);await page.mouse.down()
   await page.mouse.move(O[0]+2*scale,O[1]-3.46*scale,{steps:6});await page.mouse.up();await settle()
   const q=await pos('Q'),p=await pos('P')
   near(radius(q)/scale,4);near(radius(p)/scale,2)
   near((q[0]-O[0])/scale,2)
   await page.mouse.move(...p);await page.mouse.down()
   await page.mouse.move(O[0]+4*scale,O[1]-6*scale,{steps:5});await page.mouse.up();await settle()
   near(radius(await pos('P'))/scale,3)
   near((await pos('Q'))[0],q[0])
   await page.keyboard.press('Home');await settle()
   near((await pos('P'))[0],P[0])
   await page.keyboard.press('ArrowUp');await settle()
   near(radius(await pos('P'))/scale,2.05)
   await page.keyboard.press('ArrowLeft');await settle()
   assert.ok((await pos('Q'))[1]>Q[1])
   assert.deepEqual(errors,[])
   await page.close()
  }
  console.log('Independent angle and length drag, limits, keyboard and reset passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
