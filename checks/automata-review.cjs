'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'../gallery/prototypes')
const cases=[
 ['parity','0 1 1 0 1 1 0'],
 ['epsilon','0 012 12 12 12 3'],
 ['moore','0 1 2 2 0 0 1'],
 ['stack','0 0 0 0 0 0 0 1',[0,1,2,1,2,1,0,0]],
 ['counter','0 0 0 0 1 1 1 2',[0,1,2,3,2,1,0,0]],
 ['clock','0 1 1 1 1 2 0 1 1 1 1 1 1 3',[0,0,1,2,3,3,0,0,1,2,3,4,5,5]],
 ['paths','120 270 420'],['star','79 181 359 181 359 461']
]
async function run(){
 const browser=await chromium.launch()
 try{
  const p=await browser.newPage({offline:true,reducedMotion:'reduce',viewport:{width:1000,height:1480}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(pathToFileURL(path.join(root,'05-automata.html')).href)
  for(const [i,[name,steps,values]] of cases.entries()){
   const card=p.locator('section').nth(i)
   const frame=await (await card.locator('iframe').elementHandle()).contentFrame()
   await frame.waitForSelector('svg')
   const actual=await frame.evaluate(n=>{
    const all=s=>[...document.querySelectorAll(s)]
    const key=key=>document.documentElement.dispatchEvent(new KeyboardEvent('keydown',{key}))
    key('Home')
    return Array.from({length:n},()=>{
     const state=all('circle[id^="s"]').filter(el=>+el.getAttribute('opacity')).map(el=>el.id[1]).join('')||all('[data-token]')[0].getAttribute('cx')
     let value
     if(all('#needle').length)value=+all('#needle')[0].getAttribute('transform').match(/rotate\((\d+)/)[1]/45
     if(all('#bar').length)value=+all('#bar')[0].getAttribute('height')/26
     if(all('[data-cell]').length)value=all('[data-cell]').filter(el=>+el.getAttribute('opacity')).length
     key('ArrowRight')
     return {state,value}
    })
   },steps.split(' ').length)
   assert.equal(actual.map(x=>x.state).join(' '),steps,name)
   if(values)assert.deepEqual(actual.map(x=>x.value),values)
   await card.hover();await card.locator('button').click()
   assert.equal(await card.locator('pre').textContent(),fs.readFileSync(path.join(root,'05-'+name+'.svg'),'utf8'))
   await card.locator('button').click()
   console.log(name,actual.length,'poses')
  }
  await p.setViewportSize({width:365,height:750})
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),365)
  await p.emulateMedia({reducedMotion:'no-preference'})
  await p.reload()
  const first=p.frameLocator('iframe').first().locator('#s0')
  await first.waitFor()
  await p.waitForTimeout(1450)
  assert.equal(await first.getAttribute('opacity'),'0')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
