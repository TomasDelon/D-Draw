const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const sdk=require(path.resolve(process.argv[2]||__dirname));
const source=fs.readFileSync(path.join(__dirname,'examples/verification/similar.dd'),'utf8').trim();
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const [width,theme] of [[365,'light'],[720,'dark']]){
   const page=await browser.newPage({offline:true,viewport:{width,height:width}});
   const errors=[];page.on('pageerror',err=>errors.push(err.message));
   const load=async(input,options={})=>{
    await page.mouse.move(2,width-5);
    const {svg}=sdk.generateDiagram(input,{theme,format:'interactive-svg',...options});
    await page.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'));
   };
   const center=async sel=>{
    const b=await page.locator(sel).boundingBox();
    return [b.x+b.width/2,b.y+b.height/2];
   };
   const cue=async()=>page.locator('.halo').evaluateAll(nodes=>Object.fromEntries(nodes.map(n=>[n.dataset.link,Number(getComputedStyle(n).opacity)])));
   const settle=()=>page.waitForTimeout(210);
   const idle=async()=>assert.deepEqual(await cue(),{B:0,P:0});
   const subtle=async()=>{
    const c=await cue();
    for(const id of ['B','P'])assert.ok(c[id]>=.15&&c[id]<=.32,JSON.stringify(c));
   };
   await load(source);
   await page.locator('.halo[data-link="P"]').waitFor({timeout:3000});
   await idle();
   await page.mouse.move(24,width*.32);await settle();await subtle();
   const P=await center('.halo[data-link="P"]');
   await page.mouse.move(...P);await settle();
   const near=await cue();assert.ok(near.P>.6&&near.B>.15);
   await page.mouse.down();
   const held=await cue();assert.ok(held.P>.6&&held.B===0,JSON.stringify(held));
   const B=await center('.halo[data-link="B"]');
   await page.mouse.move(...B,{steps:6});await settle();
   assert.equal((await cue()).B,0);
   await page.mouse.up();await page.mouse.move(24,width*.32);await settle();await subtle();
   await page.mouse.move(2,width-5);await settle();await idle();
   await load(source,{profile:{interaction:{hover:false}}});
   await page.locator('.halo[data-link="P"]').waitFor({timeout:3000});
   await page.mouse.move(24,width*.32);await settle();await idle();
   for(const suffix of ['','.accessible()']){
    await load('tangentPlane((x^2-y^2)/2,-2,2,-2,2,1,1,45,2)'+suffix);
    const rings=page.locator('[data-point-hints] circle');
    await page.mouse.move(24,width*.32);
    const count=await page.evaluate(()=>document.documentElement.mathDiagram.snapshot().handles.length);
    assert.ok(count>=2);assert.equal(await rings.count(),count);
    const [x,y]=await center('[data-point-hints] circle:first-child');
    await page.mouse.move(x,y);await page.mouse.down();
    assert.equal(await rings.count(),1);
    await page.mouse.move(x+8,y+5,{steps:4});
    assert.equal(await rings.count(),1);
    await page.mouse.up();assert.equal(await rings.count(),count);
    const [u,v]=await center('[data-point-hints] circle:first-child');
    await page.mouse.move(u,v);
    await page.evaluate(()=>document.addEventListener('pointerdown',e=>window.testPointer=e.pointerId,{once:true,capture:true}));
    await page.mouse.down();
    await page.keyboard.press('Home');
    assert.ok(await rings.count()<=1);
    // Chromium can send a fresh pointerenter after synthetic cancellation
    // because the physical mouse is still inside. Inspect the cancel event itself.
    const afterCancel=await page.evaluate(()=>{
     document.documentElement.dispatchEvent(new PointerEvent('pointercancel',{pointerId:window.testPointer,bubbles:true}));
     return document.querySelectorAll('[data-point-hints] circle').length;
    });
    assert.equal(afterCancel,0);
    await page.mouse.up();
    await page.mouse.move(-5,-5);assert.equal(await rings.count(),0);
    await page.mouse.move(24,width*.32);assert.equal(await rings.count(),count);
    await page.mouse.move(-5,-5);
   }
   assert.deepEqual(errors,[]);await page.close();
   console.log(width,theme,'hover, exclusive drag, release, leave and disabled hover passed');
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err.stack.slice(0,320));process.exitCode=1});
