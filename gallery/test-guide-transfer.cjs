'use strict'
const sdk=require('../sdk')
const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const dir=__dirname+'/../output/guide-transfer'
async function main(){
 require('node:fs').mkdirSync(dir,{recursive:true})
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true,viewport:{width:420,height:420}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  for(const author of process.argv.slice(2).length?process.argv.slice(2):['terra','luna','luna-fixed','guided']){
   const trials=require('./trials/'+author+'.json')
   assert.equal(trials.length,3)
   const images=[]
   for(const version of ['first','edit'])for(const [i,pair] of trials.entries()){
    const src=pair[version],edit=version==='edit'
    const rejected=author==='luna'?[null,/Show the target T/,/Expected a declared list/][i]:author==='luna-fixed'&&i===1?/Unknown style .tint/:null
    if(rejected){
     assert.throws(()=>sdk.generateDiagram(src,{format:'interactive-svg'}),rejected)
     images.push('')
     console.log(author,version,i+1,Buffer.byteLength(src),'rejected',rejected.source)
     continue
    }
    if(i===0)assert(src.includes('parameter('+(edit?6:4)+',1,9)'))
    if(i===1)assert(src.includes('steps(0,0,3)'))
    const {manifest,artifact}=sdk.createRevision(src,{format:'interactive-svg',theme:'dark'})
    assert.equal(sdk.recoverRevision(sdk.shareRevision(manifest,artifact)).manifest.source.input,src)
    for(let j=0;j<=3;j++){
     const {objects:o,values:v}=sdk.sampleDrawing(src,j/6).observations
     if(i===0){
      const [x,y]=o.P.points[0]
      assert(Math.abs(x*x-y)<1e-8&&x>=0)
      assert(Math.abs(y-(1+8*j/3))<1e-6)
     }else if(i===1){
      assert.deepEqual(v.data,[3,edit?4:1,2])
      assert.equal(v.s,v.data.slice(0,j).reduce((a,b)=>a+b,0))
     }else{
      assert.equal(o.P.points[0][0],j)
      assert.equal(o.Q.points[0][0],edit?3:2)
     }
    }
    const svg=sdk.generateDiagram(src,{theme:'dark',format:'interactive-svg'}).svg
    await page.setContent('<style>body{margin:0;background:#101010}</style>'+svg)
    const root=page.locator('svg').first()
    const pos=()=>root.locator('[data-handle]').evaluateAll(ns=>ns.map(n=>[n.getAttribute('cx'),n.getAttribute('cy')]))
    const before=await pos()
    assert.equal(before.length,i===2?2:1)
    await page.mouse.move(419,419)
    const clipping=()=>root.evaluate(el=>{
     const box=el.getBoundingClientRect()
     return [...el.querySelectorAll('use[data-object]')].filter(n=>{
      const r=n.getBoundingClientRect()
      return r.left<box.left||r.top<box.top||r.bottom>box.bottom||r.right>box.right
     }).map(n=>n.dataset.object)
    })
    const clipped=await clipping()
    if(author==='guided')assert.deepEqual(clipped,[])
    if(clipped.length)console.log('clipped',author,version,i+1,clipped)
    images.push((await root.screenshot()).toString('base64'))
    for(let k=0;k<before.length;k++){
     const b=await root.locator('[data-handle]').nth(k).boundingBox()
     const x=b.x+b.width/2,y=b.y+b.height/2
     await page.mouse.move(x,y)
     await page.mouse.down()
     await page.mouse.move(i?x+(k?-145:145):x+20,i?y:y-75,{steps:5})
     await page.mouse.up()
     await page.waitForTimeout(70)
     const after=await pos()
     if(author==='guided')assert.deepEqual(await clipping(),[])
     assert.notDeepEqual(after[k],before[k],author+' '+i+' '+k)
     if(i===2)assert.deepEqual(after[1-k],before[1-k])
     await root.focus()
     await page.keyboard.press('Home')
     await page.waitForTimeout(70)
     assert.deepEqual(await pos(),before)
    }
    console.log(author,version,i+1,Buffer.byteLength(src))
   }
   await page.setViewportSize({width:1260,height:840})
   await page.setContent('<style>body{margin:0;background:#101010;display:grid;grid-template-columns:repeat(3,420px)}img{width:420px}</style>'+images.map(img=>!img?'<div></div>':'<img src="data:image/png;base64,'+img+'">').join(''))
   await page.screenshot({path:dir+'/'+author+'.png',fullPage:true})
   await page.setViewportSize({width:420,height:420})
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
