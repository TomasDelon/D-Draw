const {chromium}=require('../sdk/node_modules/playwright')
const fs=require('node:fs'),assert=require('node:assert/strict')
const examples=JSON.parse(fs.readFileSync('output/dd/guides.json'))
;(async()=>{
 const b=await chromium.launch()
 try{
  const p=await b.newPage({offline:true})
  const requests=[]
  p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
  const rows=[]
  for(const width of [365,800]){
   await p.setViewportSize({width:width*3,height:Math.ceil(examples.length/3)*width})
   await p.setContent('<style>body{margin:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-content:start;background:#101010}svg{width:100%;height:100%;margin:auto}</style>'+examples.map(({svg})=>'<div style="width:100%;aspect-ratio:1.55;display:flex;align-items:center;min-height:0">'+svg+'</div>').join(''))
   const metrics=await p.evaluate(()=>Array.from(document.querySelectorAll('svg'),s=>{
    const nodes=Array.from(s.querySelectorAll('text')).filter(n=>n.getClientRects().length)
    const boxes=nodes.map(n=>n.getBoundingClientRect()),bounds=s.getBoundingClientRect()
    const collisions=[]
    boxes.forEach((a,i)=>boxes.slice(0,i).forEach((b,j)=>{
     if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)
      collisions.push([nodes[i].textContent,nodes[j].textContent])
    }))
    return {width:bounds.width,collisions,clipped:boxes.some(a=>a.left<bounds.left-1||a.top<bounds.top-1||a.right>bounds.right+1||a.bottom>bounds.bottom+1)}
   }))
   metrics.forEach((m,i)=>{assert.equal(m.width,width);rows.push({width,i,...m});if(m.collisions.length||m.clipped)console.log(width,i,m)})
   if(width===365)await p.screenshot({path:'output/dd/outlines.png',clip:{x:0,y:0,width:1095,height:480}})
   await p.screenshot({path:'output/dd/sheet'+width+'.png',fullPage:true})
  }
  fs.writeFileSync('output/dd/layout.json',JSON.stringify(rows))
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.setViewportSize({width:365,height:720})
  await p.goto('file://'+require('node:path').resolve('output/dd/Science.html'))
  const frames=p.locator('iframe')
  assert.equal(await frames.count(),examples.length)
  for(let i=0;i<examples.length;i++){
   await frames.nth(i).scrollIntoViewIfNeeded()
   const svg=p.frameLocator('iframe').nth(i).locator('svg').first()
   await svg.waitFor({state:'visible',timeout:5000})
   assert.ok(await svg.locator('path,polygon,line,circle,rect').count(),examples[i].source)
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(requests,[])
  console.log(examples.length+' offline frames loaded, '+rows.length+' static layout checks')
  assert.ok(rows.every(r=>!r.clipped&&!r.collisions.length))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
