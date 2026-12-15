const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const ref=require(process.env.DDRAW_FRONTIER_REFERENCE||'../output/frontier/build/package')
const cases=require('../sdk/examples/verification/frontier.json')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs'),path=require('node:path')
async function run(){
 const browser=await chromium.launch()
 const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'frontier-'))
 let revisions=0,pairs=0
 try{
  const page=await browser.newPage({offline:true,viewport:{width:640,height:380}})
  const studio=await browser.newPage({offline:true})
  await studio.goto(pathToFileURL('sdk/output/studio/index.html').href)
  async function capture(svg){
   const file=path.join(dir,'sample.svg')
   fs.writeFileSync(file,svg)
   await page.goto('about:blank')
   await page.goto(pathToFileURL(file).href)
   const png=[]
   for(const t of [0,.16,.37,.5,.83]){
    await page.evaluate(t=>{
     const root=document.documentElement
     root.pauseAnimations()
     root.setCurrentTime(t*root.querySelector('animate').getSimpleDuration())
     return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))
    },t)
    png.push(await page.screenshot())
   }
   assert.ok(!png[0].equals(png[2]))
   return png
  }
  for(const [name,input] of Object.entries(cases))for(const format of ['interactive-svg','static-svg','animated-svg']){
   const opts={format,theme:'dark'},old=ref.createRevision(input,opts)
   assert.ok(sdk.rebuildRevision(old.manifest).artifact===old.artifact,name+' '+format)
   revisions++
   if(format==='interactive-svg'){
    const portable=ref.shareRevision(old.manifest,old.artifact)
    assert.equal(await studio.evaluate(async s=>(await window.dd.recover(s)).input,portable),input)
   }
   if(format!=='animated-svg'||!old.artifact.includes('data-shade='))continue
   const r=sdk.createRevision(input,opts),svg=sdk.shareRevision(r.manifest,r.artifact)
   const before=await capture(old.artifact),after=await capture(svg)
   for(let i=0;i<before.length;i++){
    assert.ok(before[i].equals(after[i]),name+' changed at sample '+i)
    pairs++
   }
   console.log(name,old.artifact.length,svg.length)
  }
  console.log(revisions,'historical revisions matched;',pairs,'identical playback samples')
 }finally{await browser.close();fs.rmSync(dir,{recursive:true,force:true})}
}
run().catch(e=>{console.error(e.stack.slice(0,500));process.exitCode=1})
