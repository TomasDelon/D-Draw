const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const {chromium}=require('../sdk/node_modules/playwright')
const names=['slider','gears','belt']
const sources=Object.fromEntries(names.map(id=>[id,fs.readFileSync(path.join(__dirname,'fixtures/mechanisms',id+'.dd'),'utf8').trim()]))
const near=(x,y,e=1e-9)=>assert.ok(Math.abs(x-y)<e,x+' != '+y)
const point=(o,id)=>o[id].points[0]
const delta=(a,b)=>a.map((v,i)=>v-b[i])
const len=(a,b)=>Math.hypot(...delta(a,b))
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
const tau=2*Math.PI
function geometry(source,t){return sdk.sampleDrawing(source,t).observations.objects}
for(const sign of [1,-1]){
 const source=sources.slider.replace('+sqrt',sign===1?'+sqrt':'-sqrt')
 let last
 for(let i=0;i<=192;i++){
  const m=geometry(source,i/192)
  const [o,a,b]=['O','A','B'].map(k=>point(m,k))
  near(len(o,a),1);near(len(a,b),2);near(b[1],0)
  assert.equal(Math.sign(b[0]-a[0]),sign)
  if(last)assert.ok(len(last,b)<.06)
  if(i%96===0)near(b[0],2*sign+Math.cos(i*tau/192))
  last=b
 }
}
for(const name of ['gears','belt']){
 const sense=name==='gears'?-1:1
 let prev
 for(let i=0;i<=96;i++){
  const m=geometry(sources[name],i/96)
  const [o,p,a,b]=['O','P','A','B'].map(k=>point(m,k))
  near(len(a,o),1);near(len(b,p),2)
  const radii=[delta(a,o),delta(b,p)]
  if(prev){
   const [u,v]=radii.map(([x,y],j)=>Math.atan2(prev[j][0]*y-prev[j][1]*x,x*prev[j][0]+y*prev[j][1]))
   near(u,2*tau/96);near(u,sense*2*v)
  }
  prev=radii
  if(name==='belt'){
   for(const [x,y] of [m.T.lines[0],m.U.lines[0]]){
    near(len(x,o),1);near(len(y,p),2)
    near(dot(delta(x,o),delta(y,x)),0)
    near(dot(delta(y,p),delta(y,x)),0)
   }
  }else{
   const [x,y]=[m.X,m.Y].map(v=>v.lines[0][0])
   near(dot(delta(x,o),radii[0]),1.047)
   near(dot(delta(y,p),radii[1]),2*1.937)
   for(const [u,v] of m.X.lines[0]){
    const angle=Math.atan2(v,u-3)+tau*i/96
    assert.ok(Math.hypot(u-3,v)>1.992-.055*Math.cos(32*angle))
   }
  }
 }
}
async function run(){
 const browser=await chromium.launch()
 try{
  const examples=Object.fromEntries(names.map(id=>[id,sources[id].slice(7)]))
  await require('./study-sheet.cjs')(browser,'Mechanisms',examples,{slider:'Slider–crank',gears:'External gears',belt:'Open belt'},()=> 'animated-svg')
  const page=await browser.newPage({offline:true})
  const url=file=>require('node:url').pathToFileURL(path.resolve('output/dd',file)).href
  await page.goto(url('Mechanisms.html'))
  await page.screenshot({path:'output/dd/mechanisms.png'})
  for(const name of names){
   await page.goto(url('mechanisms/'+name+'.svg'))
   const positions=await page.evaluate(()=>{
    const root=document.documentElement
    if(document.querySelector('script'))throw Error('Expected autonomous SVG')
    root.pauseAnimations()
    const time=document.querySelector('animate').getSimpleDuration()
    return Array.from({length:97},(_,i)=>{
     root.setCurrentTime(i*time/96)
     const xy=id=>{
      const c=root.querySelector('circle[data-object="'+id+'"]')
      return c?[c.cx.animVal.value,c.cy.animVal.value]:null
     }
     const tip=root.querySelector('path[data-object="X"]')?.getPointAtLength(0)
     return {A:xy('A'),B:xy('B'),O:xy('O'),P:xy('P'),tip:tip&&[tip.x,tip.y]}
    })
   })
   const first=positions[0],r=len(first.A,first.O)
   for(const [i,{A,B,O,P,tip}] of positions.entries()){
    near(len(A,O)/r,1,.01);near(len(B,P||A)/r,2,.012)
    const phi=tau*i/96*(name==='slider'?1:2)
    near((A[0]-O[0])/r,Math.cos(phi),.01);near((O[1]-A[1])/r,Math.sin(phi),.01)
    if(name==='gears')near(len(tip,A)/r,.047,.003)
   }
  }
  console.log('Both slider branches, gear mesh, pulley tangents and 291 browser phases passed')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
