'use strict'
const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const {pathToFileURL}=require('node:url')
const sdk=require('../sdk')
const scene=(a,b)=>'box(-2,2,-2,2,-2,2,4);S=sphere(1);P=plane(0,0,1,-1.7,.3);A=dot(.36,.91,0);B=dot(.36,.72,0);L=segment(A,B);show(S.glass,P.faint,A,B,L);orbitCamera('+a+','+a+','+b+');paintOrder(split)'
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true,viewport:{width:640,height:380}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(pathToFileURL(__dirname+'/../sdk/output/studio/index.html').href)
  for(const format of ['static-svg','interactive-svg','animated-svg']){
   const old=sdk.createRevision(scene(0,90),{format,theme:'dark'},{generateDiagram:require('../sdk/generation.cjs').previousFacetVisibility})
   const saved=await page.evaluate(text=>window.dd.recover(text),sdk.shareRevision(old.manifest,old.artifact))
   assert.equal(saved.revisionId,old.manifest.revisionId)
  }
  const mixed='model();P=graph(1,-2,2);G=graph(0,-1,1);A=dot(-.8,0,0);B=dot(.8,0,0);L=segment(A,B);show(P.shaded,G.glass,L);orbitCamera(0,0,90)'
  for(const format of ['static-svg','interactive-svg','animated-svg']){
   const old=sdk.createRevision(mixed,{format,theme:'dark'},{generateDiagram:require('../sdk/generation.cjs').previousMixedOrder})
   const saved=await page.evaluate(text=>window.dd.recover(text),sdk.shareRevision(old.manifest,old.artifact))
   assert.equal(saved.revisionId,old.manifest.revisionId)
   const live=await page.evaluate(([input,f])=>window.dd.compile(input,f,'dark'),[mixed,format])
   assert.ok(live.svg===sdk.createRevision(mixed,live.options).artifact,'Studio mismatch for mixed '+format)
  }
  for(const theme of ['light','dark'])for(const sign of [-1,1]){
   const src=scene(0,sign*90)
   const {artifact}=sdk.createRevision(src,{format:'interactive-svg',theme})
   await page.goto('data:image/svg+xml;base64,'+Buffer.from(artifact).toString('base64'))
   const pose=svg=>page.evaluate(async text=>{
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    const doc=text?new DOMParser().parseFromString(text,'image/svg+xml'):document
    return Array.from(doc.querySelectorAll('[data-stage] [data-object]'),n=>
     ['data-object','data-depth','cx','cy','d','fill','opacity'].map(k=>n.getAttribute(k)))
   },svg)
   const initial=await pose()
   assert(initial.some(([id,depth])=>id==='A'&&depth==='front'))
   await page.mouse.move(320,190)
   await page.mouse.down()
   await page.mouse.move(375,190-sign*42,{steps:5})
   await page.mouse.up()
   const actual=await pose()
   const target=scene(-.5*180/Math.PI,sign*(90-.4*180/Math.PI))
   const expected=await pose(sdk.createRevision(target,{format:'static-svg',theme}).artifact)
   assert.notDeepEqual(actual,initial)
   assert.deepEqual(actual.map(r=>r.slice(0,2)),expected.map(r=>r.slice(0,2)))
   for(const [i,row] of actual.entries()){
    for(const k of [2,3,4]){
     const values=r=>r[k]?.match(/-?[\d.]+/g)?.map(Number)||[]
     const a=values(row),b=values(expected[i])
     assert.equal(a.length,b.length)
     assert(a.every((n,j)=>Math.abs(n-b[j])<.021),row[0]+' projection mismatch')
    }
    assert.deepEqual(row.slice(5),expected[i].slice(5))
   }
   await page.keyboard.press('Home')
   const reset=await pose()
   assert.deepEqual(reset.map(r=>r.slice(0,2)),initial.map(r=>r.slice(0,2)))
  }
  assert.deepEqual(errors,[])
  console.log('Both sides and themes match static depth after orbit. Studio recovered six prior exports and matched three new mixed exports.')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
