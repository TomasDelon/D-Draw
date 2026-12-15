const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const examples=require('../sdk/test-mechanics.cjs')
const fs=require('node:fs'),path=require('node:path')
const out=path.resolve('output/dd/mechanics')
fs.mkdirSync(out,{recursive:true})
function render(id,format,theme){
 const r=sdk.createRevision('model();'+examples[id],{format,theme})
 return sdk.shareRevision(r.manifest,r.artifact)
}
function inspect(){
 const find=s=>Array.from(document.querySelectorAll(s)).find(el=>el.getClientRects().length&&+getComputedStyle(el).opacity>0)
 const point=id=>{
  const c=find('circle[data-object="'+id+'"]:not([data-handle])')
  return [c.cx.animVal.value,c.cy.animVal.value]
 }
 return {p:point('P'),y:point('Y'),text:find('text[data-object="Y"]')?.textContent}
}
function verify({p,y,text},x){
 const close=(a,b)=>assert.ok(Math.abs(a-b)<.04,[a,b].join(' != '))
 close(p[0],123+77*x)
 close(p[1],344-77*x*x)
 close(y[0],436+164*x)
 close(y[1],190+164/1.4*(1-x*x/2))
 assert.equal(text,(x*x).toFixed(2))
}
async function run(){
 const browser=await chromium.launch()
 try{
  for(const [width,theme] of [[365,'light'],[800,'dark']]){
   const page=await browser.newPage({offline:true,viewport:{width,height:520}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   const load=async(id,format)=>{
    const svg=render(id,format,theme)
    await page.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'))
   }
   await load('linked','interactive-svg')
   verify(await page.evaluate(inspect),1)
   const pos=await page.locator('[data-handle]').boundingBox()
   await page.mouse.move(pos.x+pos.width/2,pos.y+pos.height/2)
   await page.mouse.down()
   await page.mouse.move(277*width/800,36*width/800,{steps:10})
   await page.mouse.up()
   const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
   await settle()
   verify(await page.evaluate(inspect),2)
   await page.keyboard.press('Home');await settle()
   verify(await page.evaluate(inspect),1)
   await load('linked','animated-svg')
   await page.evaluate(()=>document.documentElement.pauseAnimations())
   for(let i=0;i<96;i++){
    await page.evaluate(i=>document.documentElement.setCurrentTime(6*(i+.1)/96),i)
    verify(await page.evaluate(inspect),Math.min(i,96-i)/24)
   }
   assert.deepEqual(errors,[])
   await page.close()
  }
  const studio=await browser.newPage({offline:true})
  const url=file=>require('node:url').pathToFileURL(path.resolve(file)).href
  await studio.goto(url('sdk/output/studio/index.html'))
  const titles={linked:'Position and height',binary:'Two-body motion',trajectories:'Unsteady flow',couple:'Force couple',components:'Force components',rolling:'Rolling contact',collision:'Elastic collision',springs:'Coupled displacement',volume:'Control volume'}
  const frames=[]
  for(const [id,title] of Object.entries(titles)){
   const s=examples[id]
   const format=id==='linked'||id==='couple'?'interactive-svg':s.includes('u=')?'animated-svg':'static-svg'
   const svg=render(id,format,'dark')
   const result=await studio.evaluate(([source,mode])=>window.dd.compile(source,mode,'dark'),['model();'+s,format])
   assert.ok(result.svg===sdk.createRevision('model();'+s,result.options).artifact,id+' Studio disagreement')
   fs.writeFileSync(path.join(out,id+'.svg'),svg)
   const size=svg.match(/viewBox="0 0 (\d+) (\d+)"/)
   const src='data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')
   frames.push('<figure><iframe title="'+title+'" style="aspect-ratio:'+size[1]+'/'+size[2]+'" src="'+src+'"></iframe><figcaption>'+title+'</figcaption></figure>')
   fs.writeFileSync(path.join(out,id+'.dd'),'model();'+s+'\n')
  }
  const sheet=path.join(out,'..','Mechanics.html')
  fs.writeFileSync(sheet,`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>D Draw · Mechanics</title>
<style>body{background:#101010;color:#ddd;margin:0 auto;max-width:1180px;padding:1.5vw}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));gap:36px 18px}figure{margin:0;align-self:end}iframe{display:block;width:100%;border:0}figcaption{text-align:center;font:italic 17px Georgia,serif;padding:10px}</style>
<main>${frames.join('')}</main></html>`)
  await studio.goto(url(sheet))
  assert.equal(studio.frames().length,10)
  for(const f of studio.frames().slice(1))assert.equal(await f.locator('svg').count(),1)
  console.log('Nine offline examples matched Studio and loaded in the sheet')
  console.log('Linked trajectory, pointer drag, reset and 192 playback positions passed')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
