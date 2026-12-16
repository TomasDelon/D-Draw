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
 ['paths','0 1 2 3'],['abstract','']
]
const loops={parity:['e00','e11'],epsilon:['aa','ab'],moore:['e00','e11','e22'],stack:['push','pop'],counter:['add','sub']}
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
   for(const id of loops[name]||[]){
    const points=await frame.locator('#'+id).evaluate(el=>Array.from({length:21},(_,j)=>{
     const p=el.getPointAtLength(el.getTotalLength()*j/20)
     return [p.x,p.y]
    }))
    const [x,y]=points[0],[end]=points[20]
    assert.ok(Math.abs(Math.abs(x-end)-28)<.01,id+' chord')
    assert.ok(Math.abs(Math.abs(y-points[10][1])-21-Math.sqrt(245))<.05,id+' height')
    points.forEach(([a,b],k)=>{
     const [c,d]=points[20-k]
     assert.ok(Math.abs(a+c-x-end)<.05&&Math.abs(b-d)<.05,id+' symmetry')
    })
   }
   if(name==='abstract'){
    assert.equal(await frame.locator('ellipse').count(),1)
    assert.equal(await frame.locator('svg > path[stroke]').count(),3)
    assert.equal(await frame.locator('circle,[marker-end],[data-token]').count(),0)
   }
   if(name==='paths'){
    assert.equal(await frame.locator('ellipse').count(),0)
    assert.equal(await frame.locator('#start,#startB').count(),2)
    assert.equal(await frame.locator('circle[id^="s"]').count(),4)
   }
   for(const id of name==='paths'?['word']:[]){
    const turns=await frame.locator('#'+id).evaluate(el=>{
     const y=el.getPointAtLength(0).y,signs=[]
     for(let j=0;j<200;j++){
      const delta=el.getPointAtLength(el.getTotalLength()*j/200).y-y
      if(Math.abs(delta)>1&&Math.sign(delta)!==signs.at(-1))signs.push(Math.sign(delta))
     }
     return signs.length
    })
    assert.ok(turns>=8&&turns%2===0,id+' repeated waves')
   }
   const actual=await frame.evaluate(n=>{
    const all=s=>[...document.querySelectorAll(s)]
    const key=key=>document.documentElement.dispatchEvent(new KeyboardEvent('keydown',{key}))
    key('Home')
    return Array.from({length:n},()=>{
     const state=all('circle[id^="s"]').filter(el=>+el.getAttribute('opacity')).map(el=>el.id[1]).join('')||''
     let value
     if(all('#needle').length)value=+all('#needle')[0].getAttribute('transform').match(/rotate\((\d+)/)[1]/45
     if(all('#bar').length)value=+all('#bar')[0].getAttribute('height')/26
     if(all('[data-cell]').length)value=all('[data-cell]').filter(el=>+el.getAttribute('opacity')).length
     key('ArrowRight')
     return {state,value}
    })
   },steps?steps.split(' ').length:0)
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
