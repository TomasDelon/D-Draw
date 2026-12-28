'use strict'
// node checks/atelier-computing.cjs [--browser]
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {test}=require('node:test')
const sdk=require('../sdk')
const dir=__dirname+'/../sdk/examples/atelier/computing/'
const sources=Object.fromEntries(require(dir+'catalog.json').map(({id,sourceFile})=>[id,readFileSync(dir+sourceFile,'utf8')]))
const interactive={format:'interactive-svg',theme:'dark'}

test('the observations in each drawing agree with the standalone query',()=>{
 for(const source of Object.values(sources)){
  const drawing=sdk.createRevision(source,interactive)
  assert.ok(sdk.rebuildRevision(drawing.manifest).artifact===drawing.artifact)
  const model=sdk.compileProgram(source)
  assert.deepEqual(sdk.compileSampler(source)(.5).observations.signals,model(.5))
 }
})

test('lower bound keeps the first equal value and accepts either end gap',()=>{
 for(const data of [[1,2,4,4,4,6,8],[0,2,2,2,2,2,9],[5,5,5,5,5,5,5]]){
  const run=sdk.compileProgram(sources['lower-bound'].replace('1,2,4,4,4,6,8',data.join(',')))
  for(let target=0;target<=9;target++){
   const {index,first,second,third}=run(0,{target})
   assert.equal(index,data.filter(d=>d<target).length)
   assert.equal(first,3)
   assert.equal(second,index<4?1:5)
   assert.equal(third,index-index%2)
  }
 }
})

test('the stable order includes the head offsets and the origin of every key',()=>{
 for(const [a,b] of [[[1,3,5,8],[2,3,6,9]],[[4,4,4,4],[4,4,4,4]],[[5,6,7,8],[0,1,2,3]]]){
  const run=sdk.compileProgram(sources['stable-merge'].replace('1,3,5,8',a.join(',')).replace('2,3,6,9',b.join(',')))
  const order=[...a,...b].map((value,i)=>({value,fromA:+(i<4)})).sort((x,y)=>x.value-y.value)
  let left=0,right=0
  for(const [i,{value,fromA}] of order.entries()){
   assert.deepEqual(run(0,{stepNumber:i+1}),{value,fromA,left,right})
   if(fromA)left++
   else right++
  }
 }
})

test('each rolling total equals a fresh sum, including repeated extrema',()=>{
 for(const a of [[3,8,2,6,5,9,4,7],[9,9,9,1,1,1,2,9]]){
  const run=sdk.compileProgram(sources['rolling-sum'].replace('3,8,2,6,5,9,4,7',a.join(',')))
  const sum=i=>a.slice(i,i+3).reduce((x,y)=>x+y)
  for(let i=1;i<=5;i++)assert.deepEqual(run(0,{startAt:i}),{
   current:sum(i),previous:sum(i-1),removed:a[i-1],added:a[i+2]
  })
 }
})

test('the last square has the largest common side length',()=>{
 for(const a of [24,22,20]){
  const run=sdk.compileProgram(sources['euclid-tiles'].replace('a=24','a='+a))
  for(let height=6;height<=16;height++){
   let gcd=height
   while(a%gcd||height%gcd)gcd--
   assert.deepEqual(run(0,{height}),{gcd,shorter:height,firstRemainder:a%height})
  }
 }
})

if(process.argv.includes('--browser'))test('drag each drawing through every position in offline Chromium',async()=>{
 const {chromium}=require('../sdk/node_modules/playwright')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
 // Initial grip point, drawing units per step, initial state and bounds.
 const gestures={
  'lower-bound':[326,45,55,0,4,0,9],
  'stable-merge':[209,280,74,0,3,1,8],
  'rolling-sum':[284,200,72,0,2,1,5],
  'euclid-tiles':[252,325,0,7.5,15,6,16]
 }
 try{
  const page=await browser.newPage({offline:true,reducedMotion:'reduce',viewport:{width:350,height:350}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
  for(const [id,[x,y,dx,dy,initial,lo,hi]] of Object.entries(gestures)){
   const svg=sdk.generateDiagram(sources[id],interactive).svg
   await page.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'))
   await frame()
   const [s,u,v]=await page.evaluate(()=>{
    const {a,e,f}=document.documentElement.getScreenCTM()
    return [a,e,f]
   })
   await page.evaluate(()=>document.documentElement.style.background='#101010')
   const original=await page.screenshot()
   const seen=new Set()
   const control=page.locator('[data-control]').first()
   for(let i=lo;i<=hi;i++){
    await page.mouse.move(u+x*s,v+y*s)
    await page.mouse.down()
    await page.mouse.move(u+(x+dx*(i-initial))*s,v+(y+dy*(i-initial))*s,{steps:4})
    await page.mouse.up()
    await frame()
    assert.equal(Math.round(Number(await control.getAttribute('aria-valuenow'))),i,id)
    seen.add((await page.screenshot()).toString('base64'))
    await page.keyboard.press('Home')
    await page.evaluate(()=>document.activeElement.blur())
    await frame()
    assert.equal(Number(await control.getAttribute('aria-valuenow')),initial,id)
   }
   assert.equal(seen.size,hi-lo+1,id)
   assert.ok(original.equals(await page.screenshot()),id+' Home')
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
