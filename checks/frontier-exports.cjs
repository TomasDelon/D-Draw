const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const examples=require('../sdk/examples/verification/frontier.json')
const out=path.resolve(process.env.DDRAW_OUT||'output/frontier')
fs.mkdirSync(out,{recursive:true})
const {chromium}=require('../sdk/node_modules/playwright')
const url=require('node:url').pathToFileURL
async function exportsCheck(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true})
  const studio=await browser.newPage({offline:true})
  await studio.goto(url('sdk/output/studio/index.html').href)
  for(const [name,input] of Object.entries(examples)){
   const r=sdk.createRevision(input,{format:'interactive-svg',theme:'dark'})
   const share=sdk.shareRevision(r.manifest,r.artifact)
   assert.equal(await studio.evaluate(async s=>(await window.dd.recover(s)).input,share),input,name)
   for(const format of ['static-svg','animated-svg']){
    const rev=sdk.createRevision(input,{format,theme:'dark'})
    assert.doesNotMatch(rev.artifact,/<script/)
    const file=path.join(out,name+'-'+format.split('-')[0]+'.svg')
    let svg=rev.artifact,portable=false
    try{
     svg=sdk.shareRevision(rev.manifest,rev.artifact)
     assert.equal(sdk.recoverRevision(svg).manifest.source.input,input)
     portable=true
    }catch(e){
     if(!/size|large|limit|bytes|MiB/i.test(e.message))throw e
     fs.writeFileSync(file+'.json',JSON.stringify(rev.manifest))
     console.log(name,format,e.message.slice(0,120))
    }
    fs.writeFileSync(file,svg)
    console.log(name,format,svg.length,portable?'editable':'sidecar')
    if(format==='static-svg')continue
    await page.goto(url(file).href)
    assert.equal(await page.locator('parsererror').count(),0)
    const probe=t=>page.evaluate(t=>{
     const root=document.documentElement
     root.pauseAnimations()
     const anim=root.querySelector('animate')
     root.setCurrentTime(t*anim.getSimpleDuration())
     const groups=[...root.querySelectorAll('g[data-frame]')]
     if(groups.length)return groups.filter(g=>getComputedStyle(g).display!=='none').map(g=>g.dataset.frame)
     return Array.from(root.querySelectorAll('path,circle'),el=>{
      const b=el.getBBox()
      return [b.x,b.y,b.width,b.height,getComputedStyle(el).strokeDashoffset]
     })
    },t)
    const start=await probe(0)
    assert.ok(JSON.stringify(start)!==JSON.stringify(await probe(.31)),name+' frozen')
    assert.ok(JSON.stringify(start)===JSON.stringify(await probe(1)),name+' seam')
   }
  }
 }finally{await browser.close()}
}
exportsCheck().catch(e=>{console.error(e.stack.slice(0,340));process.exitCode=1})
