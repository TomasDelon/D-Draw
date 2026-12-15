const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const changing=require('../sdk/examples/verification/changing-scenes.json')
const examples={...changing,...require('../sdk/examples/verification/composition.json')}
const {chromium}=require('../sdk/node_modules/playwright')
const out=path.resolve(process.env.DDRAW_OUT||'output/composition')
fs.mkdirSync(out,{recursive:true})
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true,viewport:{width:800,height:480}})
  const studio=await browser.newPage({offline:true})
  await studio.goto(require('node:url').pathToFileURL('sdk/output/studio/index.html').href)
  const errors=[],cards=[]
  page.on('pageerror',e=>errors.push(e.message))
  const settle=()=>page.evaluate(()=>new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(res))))
  for(const [name,source] of Object.entries(examples)){
   const animated=Object.hasOwn(changing,name)||['Material','Projection','Descent','Spiral','Morph'].includes(name)
   const format=animated?'animated-svg':'interactive-svg'
   if(process.env.DDRAW_REFERENCE&&['Depth','Spiral','Linked'].includes(name)){
    const old=require(process.env.DDRAW_REFERENCE)
    const previous=old.createRevision(source,{format,theme:'dark'})
    const archived=old.shareRevision(previous.manifest,previous.artifact)
    assert.equal(await studio.evaluate(async text=>(await window.dd.recover(text)).input,archived),source,name)
   }
   const r=sdk.createRevision(source,{format,theme:'dark'})
   const svg=sdk.shareRevision(r.manifest,r.artifact)
   const recovered=await studio.evaluate(async text=>(await window.dd.recover(text)).input,svg)
   assert.equal(recovered,source,name)
   const url='data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')
   fs.writeFileSync(out+'/'+name+'.svg',svg)
   assert.equal(sdk.recoverRevision(svg).manifest.source.input,source)
   await page.goto(require('node:url').pathToFileURL(out+'/'+name+'.svg').href)
   assert.equal(await page.locator('parsererror').count(),0,name)
   await page.screenshot({path:out+'/'+name+'.png'})
   cards.push('<section><iframe title="'+name+'" src="'+url+'"></iframe><details><summary>'+name+'</summary><pre>'+source+'</pre><a download="'+name+'.svg">SVG</a></details></section>')
   if(name==='Metric'){
    const gap=await page.evaluate(()=>{
     const text=[...document.querySelectorAll('text')].find(t=>t.textContent==='4').getBBox()
     const line=document.querySelector('path[data-object="D"]').getPointAtLength(0)
     return Math.max(text.y-line.y,line.y-text.y-text.height)
    })
    assert.ok(gap>=2,'Measurement clearance '+gap)
   }
   if(name==="Depth"){
    const front=page.locator("[data-depth=front]"),rear=page.locator("[data-depth=rear]")
    const old=await front.getAttribute("d");assert.ok(await rear.getAttribute("d"))
    await page.mouse.move(400,200);await page.mouse.down();await page.mouse.move(455,252,{steps:5});await page.mouse.up();await settle()
    assert.notEqual(await front.getAttribute("d"),old)
   }
   if(animated){
    assert.doesNotMatch(r.artifact,/<script/)
    const seek=t=>page.evaluate(t=>{
     const root=document.documentElement
     root.pauseAnimations();root.setCurrentTime(t)
     if(document.querySelector('[data-frame]'))return Array.from(document.querySelectorAll('[data-frame]'),el=>getComputedStyle(el).display)
     return Array.from(document.querySelectorAll('path,circle'),el=>{
      const b=el.getBBox()
      return [b.x,b.y,b.width,b.height,getComputedStyle(el).strokeDashoffset,el.tagName==='path'?el.getPointAtLength(1).x:0]
     })
    },t)
    const start=await seek(0)
    assert.notDeepEqual(await seek(2),start)
    assert.deepEqual(await seek(name==='Spiral'?8:['distance','crossing'].includes(name)?4:6),start)
   }
   if(name==='Linked'||name==='Contact'||name==='Section'){
    const linked=name!=='Contact'
    const handle=page.locator(linked?'[data-handle]':'[data-point]')
    const other=page.locator(linked?'circle[data-object="Q"]':'path').last()
    const signature=()=>other.getAttribute(linked?'cx':'d')
    const before=await signature(),box=await handle.boundingBox()
    const x=box.x+box.width/2,y=box.y+box.height/2
    await page.mouse.move(x,y);await page.mouse.down()
    await page.mouse.move(x+(linked?-55:12),y+(linked?45:-4),{steps:10})
    await page.mouse.up();await settle()
    assert.notEqual(await signature(),before,name+' drag')
    await page.keyboard.press('Home');await settle()
    assert.equal(await signature(),before,name+' reset')
   }
   assert.deepEqual(errors,[])
   console.log(name,r.artifact.length)
  }
  fs.writeFileSync(out+'/Composition.html','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>D Draw</title><style>body{margin:2em auto;max-width:880px;background:#101010;color:#ddd;font:17px Georgia}iframe{display:block;width:100%;aspect-ratio:640/380;border:0}section{margin-bottom:3em}summary{cursor:pointer}pre{white-space:pre-wrap;overflow-wrap:anywhere}a{color:#82b7e5}</style>'+cards.join('')+'<script>for(const a of document.links)a.href=a.closest("section").querySelector("iframe").src</script>')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e.stack.slice(0,600));process.exitCode=1})
