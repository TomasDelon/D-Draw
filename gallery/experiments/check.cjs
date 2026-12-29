const fs=require('node:fs'),assert=require('node:assert/strict')
const sdk=require('../../sdk')
const {chromium}=require('../../sdk/node_modules/playwright')
const {pathToFileURL}=require('node:url')
const cases=[
 ['pulley',348,65,0,35,[32,65,110]],
 ['manometer',186,159,0,-66,[62,118,174]],
 ['balance',415,126,60,0,[354,480,520]],
 ['spring',150,217,0,45,[102,202,254]],
 ['spring',463,141,-54,0,[102,202,254]]
]
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' != '+y)
for(const [name,,,,,values] of cases){
 const src=fs.readFileSync(__dirname+'/'+name+'.dd','utf8')
 for(const v of values){
  const s=sdk.sampleDrawing(src.replace(/drag\(\d+,/,'drag('+v+','),0).observations.signals
  if(name==='pulley'){
   near(s.ropeLength,190+48*Math.PI);near(2*s.rise,178-v);near(s.tension*2,s.weight)
  }else if(name==='manometer'){
   near(s.left+s.right,236);near(s.deltaP,(v-118)*19.62)
  }else if(name==='balance')near(s.ratio*(v-300),180)
  else near(s.force,(v-102)/40)
 }
}
;(async()=>{
 const b=await chromium.launch()
 try{
  const p=await b.newPage({viewport:{width:1024,height:810}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await p.goto(pathToFileURL(__dirname+'/../../output/experiments/Mecanica.html').href)
  for(const [i,[name,x,y,dx,dy]] of cases.entries()){
   const frame=p.locator('iframe').nth(Math.min(3,i)).contentFrame(),svg=frame.locator('svg')
   await svg.waitFor()
   const bounds=await svg.boundingBox(),before=await svg.innerHTML()
   const move=(x,y)=>p.mouse.move(bounds.x+x*bounds.width/600,bounds.y+y*bounds.height/340,{steps:5})
   await move(x,y);await p.mouse.down();await move(x+dx,y+dy);await p.mouse.up()
   await p.waitForTimeout(100)
   assert.notEqual(before===await svg.innerHTML(),true,name+' gesture '+i)
   await p.mouse.click(bounds.x+10,bounds.y+10)
   await p.keyboard.press('Home')
   if(i===3)await p.reload()
  }
  await p.setViewportSize({width:365,height:780})
  await p.locator('summary').first().click()
  assert.match(await p.locator('pre').first().innerText(),/scene\(600,340/)
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),365)
  assert.deepEqual(errors,[])
  console.log('Physics probes, five gestures and narrow source view passed')
 }finally{await b.close()}
})()
