'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const sdk=require('../sdk'),entries=require('../gallery/worlds.cjs').entries()
const read=id=>entries.find(r=>r.id==='world-'+id).source
const run=id=>sdk.compileProgram(read(id))
const near=(x,y,e=1e-8)=>assert(Math.abs(x-y)<e,x+' != '+y)
const well=run('spatial-curvature')
for(const R of [0,2,53,115])near(well(0,{R}).depth**2,4*R*(310-R))
near(run('photon-capture')(0).criticalInverseRadius,2/3,.00015)
for(const [id,k] of [['light-clock','dx'],['minkowski','d']]){
 const clock=run(id)
 for(const x of [0,34,136,188]){
  const m=clock(0,{[k]:x})
  near(m.gamma**2*(1-m.beta**2),1)
 }
}
const solar=run('solar-system')
for(let i=0;i<50;i++)near(solar(i*1.9).earthRadius,158)
const barrier=run('scattering')
let prev=1
for(const w of [4,11,19,30]){
 const {transmission}=barrier(3,{w})
 assert(transmission<prev&&transmission>0)
 prev=transmission
 let total=0,passed=0
 for(let j=0;j<17;j++){
  const k=2+.18*j,q=Math.sqrt(25-k*k),power=Math.exp(-(((k-3.44)/.49)**2))
  total+=power;passed+=power/(1+(25*Math.sinh(q*w/30)/(2*k*q))**2)
 }
 near(passed/total,transmission)
 for(const t of [1,3.8,5.1,7.5])near(barrier(t,{w}).mass,1,.005)
}
const tank=run('archimedes'),channel=run('viscous-channel')
for(const draft of [16,49,94,148])near(tank(0,{draft}).water,612*(472-287))
for(const speed of [60,139,249]){
 const m=channel(0,{speed})
 near(m.viscosity*m.centerSpeed,160);near(m.wallSpeed,0)
}
near(run('resonance')(0,{s:390}).lag,Math.PI/2)
const files=fs.readdirSync(path.resolve(__dirname,'../sdk/examples/worlds'),{recursive:true}).filter(f=>f.endsWith('.dd'))
assert.equal(new Set(entries.map(r=>r.source)).size,files.length)
if(process.argv.includes('--formats'))for(const {source,id} of entries){
 for(const format of ['interactive-svg','static-svg','animated-svg']){
  const r=sdk.createRevision(source,{format,theme:'dark'})
  const doc=sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact))
  assert.equal(doc.artifact,r.artifact,id);assert.equal(doc.manifest.source.input,source)
 }
 console.log(id)
}
if(process.argv.includes('--browser'))(async()=>{
 const b=await require('../sdk/node_modules/playwright').chromium.launch()
 try{
  const p=await b.newPage({offline:true,reducedMotion:'reduce',viewport:{width:820,height:680}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(7500)
  for(const id of ['barycenter','spiral-galaxy','vortex','membrane-modes','spatial-curvature','light-cone','potential','scattering','black-hole','sun','earth']){
   const svg=sdk.generateDiagram(read(id),{format:'interactive-svg',theme:'dark'}).svg
   await p.setContent('<style>body{margin:0}svg{width:100%;height:100%}</style>'+svg)
   const change=async(x,y,dx,dy)=>{
    const before=await p.evaluate(()=>document.querySelector('svg').innerHTML)
    await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y+dy,{steps:5});await p.mouse.up()
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(0)))))
    assert(await p.evaluate(v=>document.querySelector('svg').innerHTML!==v,before),id+' unchanged')
   }
   if(!['earth','sun','scattering','black-hole'].includes(id))await change(90,200,75,-40)
   const target=p.locator('[data-control] circle').last()
   if(await target.count()){
    const box=await target.boundingBox()
    await change(box.x+box.width/2,box.y+box.height/2,16,29)
   }
  }
  await p.goto(require('node:url').pathToFileURL(path.resolve(__dirname,'../output/atelier/Worlds.html')).href)
  assert.equal(await p.locator('article').count(),entries.length)
  for(const width of [365,1080]){
   await p.setViewportSize({width,height:820})
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  for(const [id,from,to] of [['pressure','1000,9.81','1020,9.81'],['balanced','1,2,3','3,1,2'],['processor','memory(2','memory(1'],['articulation','9.81','9.7'],['language','accc','ac'],['spiral-galaxy','2150','1850'],['membrane-modes','103*sin','83*sin'],['spatial-curvature','drag(53','drag(71'],['scattering','w=drag(11','w=drag(15'],['mixing','0,.78','0,.79']]){
   const card=p.locator('#world-'+id)
   await card.hover();await card.locator('.tools button').first().click()
   assert.equal((await card.locator('pre').textContent()).trim(),read(id))
   await card.locator('.edit').click()
   const input=card.locator('textarea')
   assert(read(id).includes(from))
   await input.fill(read(id).replace(from,to))
   await card.locator('.apply').click()
   await card.locator('.export:enabled,.message.error').first().waitFor({timeout:18000})
   assert(await card.locator('.export').isEnabled(),await card.locator('.message').textContent())
   await card.locator('.tools button').first().click()
  }
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
