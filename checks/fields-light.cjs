const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const examples=require('../sdk/test-fields-light.cjs')
async function run(){
 const browser=await chromium.launch()
 try{
  const titles={dipole:'Electric field and equipotentials',refraction:'Parallel interfaces',internal:'Total internal reflection',real:'Real image',virtual:'Virtual image',interference:'Double slit',wave:'Phase and probability density',spin:'Pauli transformation',nodes:'Opposite orbital signs',crystal:'Reciprocal lattice and band',spectrum:'Emission',simultaneity:'Simultaneity',transit:'Orbit, transit and flux'}
  await require('./study-sheet.cjs')(browser,'Light',examples,titles,id=>
   ['wave','spin','nodes'].includes(id)?'interactive-svg':['refraction','transit'].includes(id)?'animated-svg':'static-svg')
  const page=await browser.newPage({offline:true,viewport:{width:1180,height:2020},deviceScaleFactor:.65})
  await page.goto(require('node:url').pathToFileURL(require('node:path').resolve('output/dd/Light.html')).href)
  await page.screenshot({path:'output/dd/light.png',fullPage:true})
  const frames=Object.fromEntries(Object.keys(titles).map((id,i)=>[id,page.frames()[i+1]]))
  for(const [id,f] of Object.entries(frames)){
   assert.equal(await f.locator('[data-deferred]').count(),0,id+' missing labels')
   assert.ok(await f.locator('path').count()>0,id+' empty drawing')
  }
  assert.equal(await frames.virtual.locator('path[data-object="V"][stroke-dasharray]').count(),1)
  const signs=await frames.dipole.evaluate(sdk.auditGlyphs)
  assert.deepEqual(signs.boxes.map(b=>b.text),['+','-'])
  assert.deepEqual(signs.collisions,[])
  const events=await frames.simultaneity.evaluate(sdk.auditGlyphs)
  assert.deepEqual(events.boxes.map(b=>b.text).sort(),['A','A','B','B'])
  const data=await frames.transit.evaluate(()=>{
   const root=document.documentElement
   root.pauseAnimations()
   const curve=document.querySelector('path[data-object="T"]')
   const marker=document.querySelector('circle[data-object="F"]')
   const planet=document.querySelectorAll('circle[data-object="B"]')[1]
   return Array.from({length:97},(_,i)=>{
    root.setCurrentTime(6*i/96)
    return {width:curve.getBBox().width,x:marker.cx.animVal.value,y:marker.cy.animVal.value,planet:planet.cx.animVal.value}
   })
  })
  for(const [i,row] of data.entries()){
   const u=Math.min(i,96-i)/48,t=.8+1.6*u
   const gap=Math.abs(4*Math.cos(t))
   const near=(a,b)=>assert.ok(Math.abs(a-b)<.08,[i,a,b].join(' '))
   near(row.x,836+328*u)
   if(gap>1.25)near(row.y,190-164/1.4)
   if(gap<.75)near(row.y,190+164/1.4)
   near(row.planet,200+154*Math.cos(t))
   near(row.width/data[24].width*2,Math.max(2,1.25+gap))
  }
  const source='model();u=parameter(1,.5,1.5);P=dot(-u,0);Q=dot(u,0);V=electrostatic(.25,1,P,-1,Q);E=electric(V,7);show(P,Q,E);handle(Q)'
  const live=sdk.createRevision(source,{format:'interactive-svg'})
  await page.goto('data:image/svg+xml;base64,'+Buffer.from(live.artifact).toString('base64'))
  const inspect=()=>page.evaluate(()=>{
   const x=id=>document.querySelector('circle[data-object="'+id+'"]').cx.baseVal.value
   return [x('P'),x('Q'),document.querySelector('path[data-object="E"]').getAttribute('d')]
  })
  const before=await inspect()
  const box=await page.locator('[data-handle]').boundingBox()
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
  await page.mouse.down()
  await page.mouse.move(box.x+130,box.y+box.height/2,{steps:5})
  await page.mouse.up()
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  const after=await inspect()
  assert.ok(after[1]>before[1]+30&&after[0]<before[0]-30)
  assert.ok(Math.abs(after[0]+after[1]-640)<.04)
  assert.notEqual(after[2],before[2])
  console.log('Named source drag updated both charge positions and field arrows')
  console.log('Both charge signs, four event labels, virtual extensions and 97 synchronized transit poses passed')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
