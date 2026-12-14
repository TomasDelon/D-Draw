const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {generateDiagram}=require('./generation.cjs');
const url=svg=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:500,height:500}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  for(const solid of ['sphere','cylinder','cone','bicone','paraboloid','hyperboloid','frustum','barrel','waist','horn']){
   const input='cut('+solid+'(2),1).radius';
   const render=format=>generateDiagram(input,{format}).svg;
   const state=()=>page.evaluate(()=>{
    const radius=document.querySelector('[data-radius]').parentNode;
    return [radius.transform.animVal.getItem(0).matrix.a,radius.parentNode.transform.animVal.getItem(0).matrix.f];
   });
   await page.goto(url(render('static-svg')));
   const poster=await state();
   await page.goto(url(render('interactive-svg')));
   assert.deepEqual(await state(),poster);
   const drag=async(y,delta)=>{
    await page.mouse.move(250,y);await page.mouse.down();
    await page.mouse.move(250,y+delta,{steps:10});await page.mouse.up();
   };
   await drag(187,63);
   const [r,h]=await state();
   const radiusAt=require('./surface.cjs').radiusAt;
   assert.ok(Math.abs(h)<.1&&Math.abs(r-radiusAt(solid,0))<.001);
   await page.keyboard.press('Home');
   await page.keyboard.down('Shift');
   await drag(250,-225);
   await page.keyboard.up('Shift');
   const below=await state();
   assert.equal(below[0],poster[0]);
   assert.ok(below[1]>0);
   const width=()=>page.evaluate(()=>document.documentElement.viewBox.baseVal.width);
   const before=await width();
   await page.keyboard.press('+');
   assert.ok(Math.abs(before/await width()-1.2)<1e-6);
   await page.keyboard.press('Home');
   assert.deepEqual(await state(),poster);
   await page.keyboard.press('ArrowUp');
   assert.ok((await state())[1]<poster[1]);
   for(const delta of [127,-204]){
    await page.keyboard.press('Home');
    await page.keyboard.down('Shift');
    await drag(250,delta);
    await page.keyboard.up('Shift');
    const [before,nearPole]=await state();
    assert.ok(nearPole>0&&nearPole<1);
    assert.equal(await page.evaluate(()=>document.documentElement.getScreenCTM().f),250);
    await drag(250,36);
    const [after,moved]=await state();
    assert.ok(Math.abs(moved)<Math.abs(nearPole));
    if(solid==='sphere')assert.ok(after>before);
   }
   await page.keyboard.press('Home');
   await page.keyboard.down('Shift');
   await drag(250,-39);
   await page.keyboard.up('Shift');
   const edge=await state();
   assert.ok(Math.abs(edge[1]+50)<.001);
   assert.equal(edge[0],poster[0]);
   const animated=render('animated-svg');
   await page.goto(url(animated));
   const metrics=await page.evaluate(solid=>{
    const root=document.documentElement;
    root.pauseAnimations();
    const ring=document.querySelector('[data-radius]').parentNode;
    let max=0,min=1,peak=0;
    for(let i=0;i<=2400;i++){
     root.setCurrentTime(i/400);
     const r=ring.transform.animVal.getItem(0).matrix.a;
     const h=ring.parentNode.transform.animVal.getItem(0).matrix.f/(-100*Math.cos(.37));
     const expected={sphere:Math.sqrt(Math.max(0,1-h*h)),cylinder:1,cone:(1-h)/2,bicone:Math.abs(h),
      paraboloid:Math.sqrt(Math.max(0,(1+h)/2)),hyperboloid:Math.sqrt((1+h*h)/2),
      frustum:(3-h)/4,barrel:1-h*h/2,waist:(1+h*h)/2,horn:(1-h)**2/4};
     max=Math.max(max,Math.abs(r-expected[solid]));
     min=Math.min(min,r);peak=Math.max(peak,r);
    }
    root.setCurrentTime(0);
    return {max,min,peak};
   },solid);
   assert.deepEqual(await state(),poster);
   await page.evaluate(()=>document.documentElement.setCurrentTime(6));
   assert.deepEqual(await state(),poster);
   await page.evaluate(()=>document.querySelectorAll('animate,animateTransform').forEach(n=>n.remove()));
   assert.deepEqual(await state(),poster);
   console.log(solid,metrics);
   assert.ok(metrics.peak>.9999);
   assert.ok(metrics.max<.001);
   const minimum=Math.min(...[-1,0,1].map(t=>radiusAt(solid,t)));
   assert.ok(Math.abs(metrics.min-minimum)<.001);
   await page.goto('data:text/html,<img width="400">');
   await page.evaluate(src=>{document.querySelector('img').src=src},url(animated));
   const image=page.locator('img');
   const a=await image.screenshot();
   await page.waitForTimeout(300);
   assert.ok(!a.equals(await image.screenshot()));
  }
  assert.deepEqual(errors,[]);
  console.log('PASS offline posters, gestures, keyboard, animation and image playback');
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
