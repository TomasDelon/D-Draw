'use strict'
const fs=require('node:fs'),sdk=require('../sdk'),assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const {pathToFileURL}=require('node:url')
const url=path=>pathToFileURL(__dirname+'/../'+path).href
async function run(){
 const browser=await chromium.launch()
 try{
  const errors=[]
  const studio=await browser.newPage({offline:true})
  await studio.goto(url('sdk/output/studio/index.html'))
  for(const id of process.argv.includes('--quartet')?['lorenz','caustic','disk','membrane']:['fire','salts','relay','focus','flask','island','tank','drop','press','flow','vessels','jet','float','standing']){
   const input=fs.readFileSync(__dirname+'/../sdk/examples/scenes/'+id+'.dd','utf8').trim()
   const page=await browser.newPage({offline:true,viewport:{width:640,height:470}})
   page.on('pageerror',e=>errors.push(e.message))
   for(const format of ['static-svg','interactive-svg','animated-svg']){
    const result=await studio.evaluate(async({input,format})=>{
     const compiled=await window.dd.compile(input,format,'dark')
     const recovered=await window.dd.recover(compiled.portable)
     return {svg:compiled.svg,options:compiled.options,restored:recovered.input===input}
    },{input,format})
    const {artifact}=sdk.createRevision(input,result.options)
    assert.ok(result.restored,id+' Studio source')
    if(result.svg!==artifact){let j=0;while(artifact[j]===result.svg[j])j++;console.log(j,artifact.slice(j-42,j+38),result.svg.slice(j-42,j+38))}
    assert.ok(result.svg===artifact,id+' Studio mismatch '+format)
   }
   if(id==='salts'||id==='fire'){
    await page.emulateMedia({reducedMotion:'reduce'})
    const live=sdk.createRevision(input,{format:'interactive-svg'})
    await page.goto('data:image/svg+xml;base64,'+Buffer.from(live.artifact).toString('base64'))
    const tip=()=>page.locator('[data-control] path').first().getAttribute('d')
    const before=await tip()
    await page.mouse.move(320,210)
    await page.mouse.down()
    await page.mouse.move(410,210,{steps:5})
    await page.mouse.up()
    assert.notEqual(await tip(),before)
    await page.keyboard.press('Home')
    assert.equal(await tip(),before)
    await page.mouse.wheel(0,-500)
    await page.waitForFunction(()=>document.documentElement.viewBox.baseVal.width<640)
    await page.mouse.dblclick(20,20)
    assert.equal(await page.evaluate(()=>document.documentElement.viewBox.baseVal.width),640)
   }
   if(id==='salts'){
    await page.emulateMedia({reducedMotion:'no-preference'})
    const movie=sdk.createRevision(input,{format:'animated-svg'})
    await page.goto('data:image/svg+xml;base64,'+Buffer.from(movie.artifact).toString('base64'))
    const sample=sdk.compileSampler(input),n=Math.ceil(17.4*24)
    for(const i of [19,28,40,47,63,135,178,327,398]){
     const expected=sample(i/n).svg
     const error=await page.evaluate(({t,expected})=>{
      const root=document.documentElement
      root.pauseAnimations()
      root.setCurrentTime(t)
      const ref=new DOMParser().parseFromString(expected,'image/svg+xml').documentElement
      const matrix=el=>{
       const list=el.transform.animVal
       let m=new DOMMatrix()
       for(let i=0;i<list.numberOfItems;i++)m=m.multiply(list.getItem(i).matrix)
       return m
      }
      const nodes=ref.querySelectorAll('use')
      const actual=root.querySelectorAll('use')
      if(nodes.length!==84||actual.length!==nodes.length)throw Error('Missing particle instances')
      return Math.max(...Array.from(nodes,(el,j)=>{
       const visible=getComputedStyle(actual[j]).display!=='none'
       if(visible!==(Number(el.getAttribute('opacity'))>0))throw Error('Particle visibility at '+t+'s instance '+j)
       const a=matrix(el),b=matrix(actual[j])
       return Math.hypot(a.e-b.e,a.f-b.f,a.a-b.a,a.b-b.b)
      }))
     },{t:(i+.3)*17.4/n,expected})
     assert(error<.002,'crystal pose '+i+': '+error)
    }
   }
   await page.close()
   console.log(id,'Studio parity and recovery passed')
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
