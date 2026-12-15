const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const {chromium}=require('../sdk/node_modules/playwright')
const fixtures={...require('../sdk/test-tracked-labels.cjs'),
 intersection:'model();A=dot(-2,-1);B=dot(2,1);C=dot(-2,1);D=dot(2,-1);P=dot(0,0);L=segment(A,B);K=segment(C,D);show(L,K,P);label(P,P)'}
const distance=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])
function pose(){
 const root=document.documentElement
 function point(id){
  const c=root.querySelector('circle[data-object="'+id+'"]:not([data-handle])')
  return [c.cx.animVal.value,c.cy.animVal.value]
 }
 const P=point('P'),Q=point('Q'),offsets={}
 for(const t of root.querySelectorAll('text')){
  const id=t.dataset.object
  const p=id==='P'?P:id==='Q'?Q:P.map((x,i)=>(x+Q[i])/2)
  if(+getComputedStyle(t).opacity<.99)throw Error('Invisible '+id)
  offsets[id]=[t.x.animVal.getItem(0).value-p[0],t.y.animVal.getItem(0).value-p[1]]
 }
 return {P,Q,offsets}
}
let maxStep=0
function verify(rows,name){
 assert.ok(rows.some(r=>distance(r.P,rows[0].P)>80),name+' motion')
 for(const [i,row] of rows.entries()){
  const prev=rows[(i+rows.length-1)%rows.length]
  for(const id of name==='orbit'?['P','Q','L']:['P','Q']){
   const o=row.offsets[id]
   const d=distance(o,prev.offsets[id])
   maxStep=Math.max(maxStep,d)
   assert.ok(d<4.08,name+' '+i+' '+id+' jump '+d)
   const gap=distance(o,[0,0])
   assert.ok(gap>=15&&gap<=34,name+' gap '+gap)
   if(id!=='L')assert.ok(gap<=distance(row[id].map((x,j)=>x+o[j]),row[id==='P'?'Q':'P'])+.02)
  }
 }
}
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  for(const width of [365,800])for(const theme of ['light','dark']){
   await page.setViewportSize({width,height:600})
   async function load(s,format){
    const svg=sdk.createRevision(s,{format,theme}).artifact
    await page.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'))
   }
   for(const name of ['orbit','crossing']){
    await load(fixtures[name],'animated-svg')
    const rows=await page.evaluate(()=>{
     const svg=document.documentElement
     svg.pauseAnimations()
     return svg.querySelector('animate').getSimpleDuration()
    })
    const samples=[]
    for(let i=0;i<193;i++){
     await page.evaluate(t=>document.documentElement.setCurrentTime(t),rows*i/192)
     samples.push(await page.evaluate(pose))
    }
    verify(samples,name)
   }
   if(width===800&&theme==='dark'){
    await load(fixtures.orbit,'interactive-svg')
    const samples=[await page.evaluate(pose)]
    await page.mouse.move(750,200)
    await page.mouse.down()
    for(let i=1;i<=128;i++){
     await page.mouse.move(750-220*Math.PI*i/128,200)
     await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
     samples.push(await page.evaluate(pose))
    }
    await page.mouse.up()
    verify(samples,'orbit')
    assert.ok(distance(samples[0].P,samples.at(-1).P)<2,'full camera turn')
   }
   for(const [name,count] of Object.entries({intersection:1,arrow:3,curve:1,repeat:2,overflow:0,orbit:3,double:2,triple:2})){
    await load(fixtures[name]||'molecule();C1(0,0);'+(name==='double'?'O1(2,0);bond(C1,O1,2)':'N1(2,0);bond(C1,N1,3)'),'static-svg')
    const {boxes,collisions,truncated}=await page.evaluate(sdk.auditGlyphs)
    assert.equal(boxes.length,count,name)
    assert.deepEqual(collisions,[])
    assert.ok(!truncated)
    if(name==='curve'){
     const gap=await page.evaluate(()=>{
      const path=document.querySelector('path[data-object="F"]')
      const anchor=path.getPointAtLength(path.getTotalLength()/2)
      const text=document.querySelector('text')
      return Math.hypot(anchor.x-text.x.baseVal.getItem(0).value,anchor.y-text.y.baseVal.getItem(0).value)
     })
     assert.ok(gap>=14&&gap<=24,'curve midpoint distance '+gap)
    }
    const issue=await page.evaluate(boxes=>{
     const root=document.documentElement,r=root.getBoundingClientRect(),m=root.getScreenCTM()
     if(Math.abs(m.a-m.d)>.0001)return 'distortion'
     for(const t of root.querySelectorAll('text'))if(parseFloat(getComputedStyle(t).fontSize)*m.a<10.99)return 'font'
     for(const b of boxes){
      if(b.left<0||b.top<0||b.right>r.width||b.bottom>r.height)return 'clip'
      for(const path of root.querySelectorAll('path,circle')){
       const length=path.getTotalLength(),matrix=path.getScreenCTM()
       for(let i=0;i<=length;i+=.5){
        const p=path.getPointAtLength(i).matrixTransform(matrix),x=p.x-r.left,y=p.y-r.top
        if(x>b.left-1&&x<b.right+1&&y>b.top-1&&y<b.bottom+1)return b.text+' covers '+path.tagName
       }
      }
     }
    },boxes)
    assert.ok(!issue,name+' '+issue)
   }
  }
  assert.deepEqual(errors,[])
  console.log('129 live poses, 1544 animation poses and 32 static ink checks passed, maximum offset step',maxStep)
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
