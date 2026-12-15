const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const examples=require('../sdk/test-drafting.cjs')
const path=require('node:path')
async function run(){
 const browser=await chromium.launch()
 try{
  const sheet=require('./study-sheet.cjs')
  await sheet(browser,'Drafting',examples,{drawing:'Section and elevation',local:'Rotating datum',tiling:'Lattice',symbol:'Two instances',field:'Cell values',hinge:'Shared boundary'},id=>['drawing','local','hinge'].includes(id)?'animated-svg':id==='field'?'interactive-svg':'static-svg')
  const page=await browser.newPage({offline:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const url=file=>require('node:url').pathToFileURL(path.resolve('output/dd',file)).href
  await page.goto(url('Drafting.html'))
  await page.screenshot({path:'output/dd/drafting.png',fullPage:true})
  await page.goto(url('drafting/drawing.svg'))
  const dimensions=await page.evaluate(()=>{
   const root=document.documentElement
   root.pauseAnimations()
   return Array.from({length:49},(_,i)=>{
    root.setCurrentTime(i/8)
    const active=id=>[...root.querySelectorAll('[data-object="'+id+'"]')].filter(n=>n.getClientRects().length)
    const h=active('H')[0],g=active('G')[0],d=active('D').find(n=>n.localName==='text')
    const bounds=n=>{const {x,y,width,height}=n.getBBox();return [x,y,width,height]}
    return [bounds(h),bounds(g),d?.textContent,h.getAttribute('fill')]
   })
  })
  for(const [i,[fill,edges,reading,paint]] of dimensions.entries()){
   assert.deepEqual(fill,edges)
   assert.equal(paint,'url(#paint-H)')
   assert.ok(Math.abs(parseFloat(reading)-(2+Math.min(i,48-i)/6))<1e-5,reading)
  }
  for(const t of [0,.25,.5,.75,1]){
   const svg=sdk.sampleDrawing('model();'+examples.drawing,t).svg
   const delta=await page.evaluate(async svg=>{
    const doc=new DOMParser().parseFromString(svg,'image/svg+xml'),root=doc.documentElement
    const h=root.querySelector('[data-object="H"]')
    const [w,b]=[root.viewBox.baseVal.width,root.viewBox.baseVal.height]
    const canvas=document.createElementNS('http://www.w3.org/1999/xhtml','canvas')
    canvas.width=w;canvas.height=b
    const context=canvas.getContext('2d',{willReadFrequently:true})
    const pixels=async()=>{
     const image=new Image()
     image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(root))
     await image.decode()
     context.clearRect(0,0,w,b)
     context.drawImage(image,0,0,w,b)
     return context.getImageData(0,0,w,b).data
    }
    const painted=await pixels()
    h.setAttribute('fill','none')
    const bare=await pixels(),area=new Path2D(h.getAttribute('d'))
    let inside=0,outside=0
    context.lineWidth=2
    for(let i=0;i<bare.length;i+=4)if(Math.abs(painted[i]-bare[i])+Math.abs(painted[i+1]-bare[i+1])>5){
     const x=i/4%w+.5,y=Math.floor(i/4/w)+.5
     if(context.isPointInPath(area,x,y))inside++
     else if(!context.isPointInStroke(area,x,y))outside++
    }
    return {inside,outside}
   },svg)
   assert.ok(delta.inside>300);assert.equal(delta.outside,0)
  }
  await page.goto(url('drafting/local.svg'))
  for(let i=0;i<=48;i++){
   const captions=await page.evaluate(t=>{
    const root=document.documentElement
    root.pauseAnimations();root.setCurrentTime(t)
    const text=[...root.querySelectorAll('text')].filter(e=>e.getClientRects().length)
    const dim=text.find(n=>n.dataset.object==='Q'),b=dim.getBBox()
    for(const l of root.querySelectorAll('path[data-object]')){
     if(!l.getClientRects().length)continue
     const length=l.getTotalLength()
     for(let j=0;j<=length;j+=2){
      const p=l.getPointAtLength(j)
      if(p.x>b.x&&p.x<b.x+b.width&&p.y>b.y&&p.y<b.y+b.height)throw Error('Dimension collision at '+t)
     }
    }
    return text.map(e=>[e.textContent,e.getScreenCTM().b,+getComputedStyle(e).opacity])
   },i/8)
   assert.deepEqual(captions,[['4±0.01 mm',0,1],['B',0,1]])
  }
  await page.goto(url('drafting/field.svg'))
  const cells=()=>page.evaluate(()=>[...document.querySelectorAll('[data-cell]')].map(e=>[+e.dataset.cell,e.getAttribute('fill'),e.getAttribute('d')]).sort((a,b)=>a[0]-b[0]))
  const initial=await cells()
  assert.equal(initial.length,12)
  await page.mouse.move(400,200);await page.mouse.down()
  await page.mouse.move(560,320,{steps:10});await page.mouse.up()
  await page.evaluate(()=>new Promise(requestAnimationFrame))
  const changed=await cells()
  assert.notDeepEqual(initial,changed)
  assert.deepEqual(initial.map(v=>v.slice(0,2)),changed.map(v=>v.slice(0,2)))
  assert.deepEqual(errors,[])
  console.log('49 section frames, 5 raster clips, upright measurements and calibrated cell colors passed')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
