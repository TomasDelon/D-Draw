'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const sdk=require('../sdk')
const {chromium}=require('../sdk/node_modules/playwright')
const read=id=>fs.readFileSync(path.resolve(__dirname,'../sdk/examples',id==='dispersion'?'atelier/waves/glass-spectrum.dd':'scenes/'+id+'.dd'),'utf8')
;(async()=>{
 const b=await chromium.launch()
 try{
  const p=await b.newPage({offline:true,viewport:{width:720,height:440}})
  p.setDefaultTimeout(5000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const show=async id=>{
   const svg=sdk.generateDiagram(read(id),{format:'interactive-svg',theme:'dark'}).svg
   await p.setContent('<style>body{margin:0}svg{width:720px;height:440px}</style>'+svg)
   console.log(id,svg.length)
  }
  await show('inertial-tank')
  const surface=()=>p.locator('path[stroke="#a3effc"]').first().getAttribute('d')
  const flat=await surface()
  await p.mouse.move(350,220);await p.mouse.down();await p.mouse.move(432,220,{steps:5});await p.mouse.up()
  assert.notEqual(await surface(),flat)
  const moving=await surface()
  await p.waitForFunction(d=>document.querySelector('path[stroke="#a3effc"]').getAttribute('d')!==d,moving,{timeout:2000})
  await p.keyboard.press('Home')
  await p.waitForFunction(d=>document.querySelector('path[stroke="#a3effc"]').getAttribute('d')===d,flat,{timeout:2000})
  await show('bored-hub')
  const cap=()=>p.locator('[fill-rule=evenodd]').last().getAttribute('d')
  const start=await cap()
  assert.equal(start.split('M').length,7)
  await p.mouse.move(360,220);await p.mouse.down();await p.mouse.move(456,260,{steps:5});await p.mouse.up()
  await p.waitForFunction(d=>Array.from(document.querySelectorAll('[fill-rule=evenodd]')).at(-1).getAttribute('d')!==d,start,{timeout:2000})
  assert.equal((await cap()).split('M').length,7)
  for(const id of ['dispersion','penumbra','glass-interface']){
   await show(id)
   const hit=p.locator('[data-control]').first()
   const before=await hit.getAttribute('aria-valuenow')
   await hit.focus();await p.keyboard.press('ArrowRight')
   await p.waitForFunction(v=>document.querySelector('[data-control]').getAttribute('aria-valuenow')!==v,before,{timeout:2000})
  }
  for(const id of ['damped-basin','ripple-light','breakwater'])await show(id)
  await p.goto(pathToFileURL(path.resolve(__dirname,'../output/atelier/Physical.html')).href)
  await p.waitForFunction(()=>document.querySelectorAll('article').length===8,null,{timeout:5000})
  for(const width of [365,1080]){
   await p.setViewportSize({width,height:800})
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  for(const id of ['inertial-tank','damped-basin','ripple-light','glass-interface','penumbra','dispersion','breakwater','bored-hub']){
   const card=p.locator(id==='dispersion'?'#lab-glass-spectrum':'#scene-'+id)
   await card.hover()
   await card.locator('.tools button').first().click()
   assert.equal((await card.locator('pre').textContent()).trim(),read(id).trim())
   await card.locator('.edit').click()
   const input=card.locator('textarea')
   const text=await input.inputValue()
   const [before,after]={
    'inertial-tank':['.16)','.24)'],'damped-basin':['.018,','.012,'],
    'ripple-light':['amp=.105','amp=.08'],'glass-interface':['1.52','1.4'],
    penumbra:['340','390'],dispersion:['306','325'],
    breakwater:['.001,','.012,'],'bored-hub':['.46,B','.32,B']
   }[id]
   assert(text.includes(before))
   await input.fill(text.replace(before,after))
   await card.locator('.apply').click({timeout:3000})
   await card.locator('.export:enabled,.message.error').first().waitFor({timeout:8000})
   assert(await card.locator('.export').isEnabled(),await card.locator('.message').textContent())
   await card.locator('.tools button').first().click()
  }
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
