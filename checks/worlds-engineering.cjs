'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const sdk=require('../sdk')
const files=['computing','engineering','electromagnetism'].flatMap(group=>{
 const dir=path.join(__dirname,'../sdk/examples/worlds',group)
 return fs.readdirSync(dir).filter(id=>id.endsWith('.dd')).map(id=>[id.slice(0,-3),fs.readFileSync(path.join(dir,id),'utf8')])
})
const compiled={},svgs={}
for(const [id,source] of files){
 const revision=sdk.createRevision(source,{format:'interactive-svg',theme:'dark'})
 const recovered=sdk.recoverRevision(sdk.shareRevision(revision.manifest,revision.artifact))
 assert.equal(recovered.manifest.source.input,source)
 assert.equal(recovered.artifact,revision.artifact)
 assert.doesNotMatch(revision.artifact,/NaN|Infinity|<text\b/)
 svgs[id]=revision.artifact
 compiled[id]=sdk.compileProgram(source)
}
const near=(x,y)=>assert(Math.abs(x-y)<1e-6,[x,y].join(' != '))
for(let i=1;i<=6;i++){
 const a=[7,4,8,2,6,1,3],v=compiled['selection-pass'](0,{cursor:i})
 assert.equal(v.incumbent,a.indexOf(Math.min(...a.slice(0,i))))
 assert.equal(v.winner,a.indexOf(Math.min(...a.slice(0,i+1))))
 const h=compiled['heap-order'](0,{pointer:i})
 assert.equal(h.parent,(i-1)>>1)
 assert(h.low<=h.high)
}
for(let price=1;price<=8;price++){
 const s=compiled['weighted-routes'](0,{price})
 assert.equal(s.upper,7)
 assert.equal(s.lower,2+price)
}
for(let i=0;i<=48;i++){
 const q=i/48,t=8*q
 const g=compiled['gear-pair'](18*q)
 near(20*g.input+30*g.output,0)
 near(g.speedA,-g.speedB)
 const l=compiled['scissor-lift'](0,{w:124+248*q})
 near(Math.hypot(l.width,l.height),385)
 const beam=compiled['bending-beam'](0,{loadN:23+107*q})
 near(beam.deflection,beam.force*beam.length**3/(3*beam.stiffness))
 const rc=compiled['rc-charge'](0,{clock:4*q})
 near(rc.voltage,6*(1-Math.exp(-4*q)))
 near(rc.voltage+2*rc.current,6)
 const coil=compiled['flux-loop'](t)
 near(coil.emf,-Math.PI/4*Math.cos(Math.PI*t/4))
 near(coil.flux,Math.sin(Math.PI*t/4))
 const stator=compiled['rotating-field'](9*q)
 near(stator.magnitude,124.5)
 near(stator.horizontal,124.5*Math.cos(2*Math.PI*q))
 near(stator.vertical,124.5*Math.sin(2*Math.PI*q))
 const wave=compiled['plane-wave'](6*q)
 near(wave.Ez,1.54*Math.cos(2*Math.PI*q))
 near(wave.Ez,-wave.cBy)
 near(wave.power,-wave.Ez*wave.cBy)
}
console.log(files.length+' interactive round trips, discrete choices and 49 physics samples per scene passed')
async function browser(){
 const b=await require('../sdk/node_modules/playwright').chromium.launch()
 try{
  const p=await b.newPage({offline:true,reducedMotion:'reduce',viewport:{width:1200,height:1200}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.setContent('<style>body{margin:0;display:grid;grid-template-columns:repeat(3,400px);background:#101010}iframe{border:0;width:400px;height:300px}</style>'+files.map(()=>'<iframe></iframe>').join(''))
  for(const [i,frame] of p.frames().slice(1).entries()){
   const [id]=files[i]
   await frame.setContent('<style>body{margin:0}svg{display:block;width:100%;height:100%}</style>'+svgs[id])
  }
  if(process.env.WORLDS_SHEET)await p.screenshot({path:process.env.WORLDS_SHEET})
  const drags={
   'heap-order':[396,378,-132,0],'selection-pass':[320,115,153,0],'weighted-routes':[457,279,0,49],
   'rc-charge':[214,335,150,0],'scissor-lift':[428,403,-112,0],'bending-beam':[522,194,0,-58],
   'gear-pair':[141,209,94,0],'plane-wave':[360,230,60,35],'rotating-field':[330,230,80,0],'flux-loop':[406,112,95,0]
  }
  for(const [i,f] of p.frames().slice(1).entries()){
   const [id]=files[i]
   const [x,y,dx,dy]=drags[id]
   const [[a,b],[c,d]]=await f.evaluate(([x,y,dx,dy])=>{
    const transform=document.querySelector('svg').getScreenCTM()
    return [[x,y],[x+dx,y+dy]].map(([u,v])=>{
     const point=new DOMPoint(u,v).matrixTransform(transform)
     return [point.x,point.y]
    })
   },[x,y,dx,dy])
   const left=400*(i%3),top=300*Math.floor(i/3)
   const drawing=()=>f.evaluate(()=>Array.from(document.querySelectorAll('path,circle,g,rect')).map(e=>['d','transform','cx','cy','x','fill','opacity'].map(k=>e.getAttribute(k)).join(',')).join('|'))
   await p.mouse.move(left+a,top+b)
   const before=await drawing()
   await p.mouse.down()
   await p.mouse.move(left+c,top+d,{steps:5})
   await p.mouse.up()
   await f.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
   assert(before!==await drawing(),id+' did not respond to drag')
  }
  assert.deepEqual(errors,[])
  console.log('Offline Chromium pointer drags passed for all '+files.length+' studies')
 }finally{await b.close()}
}
if(process.argv.includes('--browser'))browser().catch(e=>{console.error(e);process.exitCode=1})
