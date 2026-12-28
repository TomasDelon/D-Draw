'use strict'
const fs=require('node:fs'),assert=require('node:assert/strict')
const sdk=require('../sdk')
const read=name=>fs.readFileSync(__dirname+'/../sdk/examples/worlds/quantum/'+name+'.dd','utf8')
function near(a,b,tol=1e-8){assert(Math.abs(a-b)<tol,JSON.stringify({a,b,tol}))}
const packet=sdk.compileProgram(read('tunneling'))
let period=Infinity
for(const edge of [74,128,180,225]){
 const initial=packet(0,{edge}),swapped=packet(3,{edge}),split=packet(1.5,{edge})
 assert(initial.left>initial.right&&initial.even<initial.odd&&initial.odd<initial.height)
 near(initial.left,swapped.right)
 near(initial.right,swapped.left)
 near(split.left,split.right)
 near(initial.center,swapped.center)
 assert(initial.center>0&&initial.period<period)
 period=initial.period
 for(let i=0;i<13;i++)near(packet(i/2,{edge}).mass,1,1e-6)
 for(const mode of ['even','odd']){
  const k=Math.sqrt(initial[mode]),q=Math.sqrt(initial.height-initial[mode])
  near(-k/Math.tan(.85*k),q*Math.tanh(.15*q)**(mode==='odd'?-1:1),1e-6)
 }
}
const pair=sdk.compileProgram(read('uncertainty'))
for(const sigma of [36,82,117]){
 const {positionDeviation:x,momentumDeviation:p}=pair(0,{sigma})
 near(x,sigma/90);near(x*p,.5)
}
const slit=sdk.compileProgram(read('double-slit'))
for(const d of [56,78,110]){
 const {fringeSpacing,center,dark}=slit(4,{d})
 near(fringeSpacing*d,5310);near(center,1);near(dark,0)
}
for(const angle of [0,.45,1.3,Math.PI/2]){
 const query=sdk.compileProgram(read('orbital').replace('camera(.28,.92','camera('+angle+',0'))
 const {core,offset,transverse,axial}=query(0)
 near(core,Math.sin(angle)**2)
 near(axial**2+transverse**2,1)
 near(offset,Math.exp(-.5))
}
const drag={'double-slit':[152,231,152,221,98],uncertainty:[442,165,462,165,102],tunneling:[360,128,360,158,158]}
async function run(){
 const browser=process.argv.includes('--browser')?await require('../sdk/node_modules/playwright').chromium.launch():null
 try{
  for(const name of [...Object.keys(drag),'orbital']){
   const source=read(name)
   for(const format of ['static-svg','interactive-svg','animated-svg']){
    const {manifest,artifact}=sdk.createRevision(source,{format,theme:'dark'})
    assert.equal(sdk.recoverRevision(sdk.shareRevision(manifest,artifact)).artifact,artifact)
    if(format!=='interactive-svg')assert(!artifact.includes('<script'))
    if(!browser||format!=='interactive-svg')continue
    const page=await browser.newPage({offline:true,viewport:{width:720,height:540}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.setContent('<style>body{margin:0}svg{display:block;width:100%;height:100%}</style>'+artifact)
    const [x,y,u,v,value]=drag[name]||[300,280,420,244]
    const before=await page.locator('svg').innerHTML()
    await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(u,v,{steps:5});await page.mouse.up()
    if(value)await page.waitForFunction(v=>Math.abs(+document.querySelector('[data-control]').getAttribute('aria-valuenow')-v)<.01,value,{timeout:2500})
    else assert.notEqual(await page.locator('svg').innerHTML(),before)
    assert.deepEqual(errors,[])
    await page.close()
   }
   console.log(name,'passed')
  }
 }finally{await browser?.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
