const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const examples=require('../sdk/examples/verification/changing-scenes.json')
const out=path.resolve(process.env.DDRAW_OUT||'output/orbit')
fs.mkdirSync(out,{recursive:true})
async function verify(){
 const browser=await require('../sdk/node_modules/playwright')[process.env.STUDIO_BROWSER||'chromium'].launch()
 try{
  const page=await browser.newPage()
  const studio=await browser.newPage()
  for(const tab of [studio,page])await tab.route(/^https?:/,route=>route.abort())
  await studio.goto(require('node:url').pathToFileURL('sdk/output/studio/index.html').href)
  for(const [name,input] of Object.entries(examples)){
   const r=sdk.createRevision(input,{format:'animated-svg',theme:'dark'})
   const file=path.join(out,name+'.svg'),svg=sdk.shareRevision(r.manifest,r.artifact)
   fs.writeFileSync(file,svg)
   fs.writeFileSync(path.join(out,name+'.dd'),input)
   await page.goto(require('node:url').pathToFileURL(file).href)
   const frame=t=>page.evaluate(t=>{
    const root=document.documentElement
    root.pauseAnimations()
    root.setCurrentTime(t)
    const shown=Array.from(document.querySelectorAll('[data-frame]')).filter(node=>getComputedStyle(node).display!=='none')
    return {visible:shown.length,text:shown.map(n=>n.textContent).join(''),paths:shown.flatMap(n=>Array.from(n.querySelectorAll('path'),p=>p.getAttribute('d')))}
   },t)
   const duration=name==='shell'?6:4
   const start=await frame(0),mid=await frame(duration/2+.001)
   assert.ok(start.visible<=1&&mid.visible===1)
   if(name==='distance'){
    assert.equal(start.text,'1');assert.equal(mid.text,'3')
    assert.equal((await frame(1.001)).text,'2')
   }
   if(name==='crossing'){assert.equal(start.paths.length,0);assert.ok(mid.paths[0].length>100)}
   if(name==='shell')assert.notEqual(mid.paths[0],start.paths[0])
   assert.deepEqual(await frame(duration+.001),start)
   assert.equal(await studio.evaluate(async text=>(await window.dd.recover(text)).input,svg),input)
   console.log(name,svg.length)
  }
 }finally{await browser.close()}
}
verify().catch(e=>{console.error(e.stack.slice(0,400));process.exitCode=1})
