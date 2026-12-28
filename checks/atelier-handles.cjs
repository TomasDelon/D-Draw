const scene=require('../sdk/scene.cjs')
const sdk=require('../sdk/index.cjs')
const {chromium}=require('../sdk/node_modules/playwright')
const fs=require('node:fs')
const arithmetic='scene(100,100,1);a=drag(1.2,1,2);b=1.2^3;observe(flag,step(a^3,b));circle(0,0,1,#000000)'
const assert=require('node:assert/strict')
assert.deepEqual(scene.renderer(scene.parse(arithmetic).spec).render('static-svg').observations.signals,sdk.compileProgram(arithmetic)())
async function interaction(){
 const browser=await chromium.launch()
 try{
  const p=await browser.newPage({offline:true,reducedMotion:'reduce',viewport:{width:400,height:400}})
  const errors=[];p.on('pageerror',e=>errors.push(e.message))
  async function load(s){
   const {svg}=scene.renderer(scene.parse(s).spec).render('interactive-svg')
   await p.goto('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg))
  }
  await load('scene(400,400,1);a=drag(0,0,1);b=0*(-1);f(x)=x;circle(200+50*atan2(b,a-1),50,4,#ffffff)')
  const original=await p.getAttribute('circle','cx')
  await p.focus('svg')
  await p.keyboard.press('Home')
  await p.waitForTimeout(100)
  assert.ok(+original<50);assert.equal(original,await p.getAttribute('circle','cx'))
  for(const tx of [0,100]){
   const s='scene(400,400,1);a=drag(0,0,10);group('+tx+',0,0,1,1);handle(a,steps,point(10,100),point(210,100));rect(10,80,200,40,#ffffff);circle(10+20*a,100,5,#000000);end();end()'
   await load(s)
   await p.mouse.click(110+tx,100)
   await p.waitForTimeout(100)
   assert.equal(+await p.getAttribute('[data-control]','aria-valuenow'),5)
  }
  for(const file of ['waves/polarization','dynamics/charged-helix']){
   const s=fs.readFileSync(__dirname+'/../sdk/examples/atelier/'+file+'.dd','utf8')
   await load(s)
   const hit=p.locator('[data-control]')
   const val=async()=>+await hit.getAttribute('aria-valuenow')
   const prior=await val()
   await p.mouse.move(50,90);await p.mouse.down();await p.mouse.move(90,110);await p.mouse.up()
   await p.waitForTimeout(100)
   const afterOrbit=await val()
   const box=await hit.locator('circle').first().boundingBox()
   const [dx,dy]=await hit.evaluate(g=>[+g.dataset.dx,+g.dataset.dy].map(d=>d*g.ownerSVGElement.getScreenCTM().a))
   const x=box.x+box.width/2,y=box.y+box.height/2,delta=prior>1?-50:-.25
   await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx*delta,y+dy*delta);await p.mouse.up()
   await p.waitForTimeout(100)
   assert.equal(afterOrbit,prior);assert.ok(Math.abs((await val()-prior)/delta-1)<.06,file)
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
interaction().then(()=>console.log('PASS branch, translated steps and projected handles'))
