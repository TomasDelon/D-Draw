const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('../sdk/node_modules/playwright');
const sdk=require(path.resolve(process.argv[2]||'sdk'));
const cases=require('./fixtures/geometry-b-interactions.json');
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({offline:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const box=()=>page.evaluate(()=>document.documentElement.getAttribute('viewBox'));
  // The live space renderer adds link metadata and reorders attributes.
  // Compare rendered geometry, including the transform of each object.
  const picture=()=>page.evaluate(()=>JSON.stringify(
   [...document.querySelectorAll('path,line,circle,polygon,polyline')].map(e=>
    ['d','points','cx','cy','r','x1','y1','x2','y2','transform'].map(k=>e.getAttribute(k)))));

  async function drag(x,y,u,v,key){
   if(key)await page.keyboard.down(key);
   await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(u,v,{steps:4});await page.mouse.up();
   if(key)await page.keyboard.up(key);
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  }
  for(const m of cases)sdk.rebuildRevision(m);
  const sources=['fn(x^2)',...cases.slice(0,8).map(m=>m.source.input).filter(s=>!s.startsWith('fn')),'tangentPlane((x^2-y^2)/2,-2,2,-2,2,1,1,45,2)','gallery(sphere-slice)','gallery(torus-slice)','space();S=sphere(5);H=plane(2,1,2,9);O=(0,0,0);F=foot(O,H);cut(S,H).depth'];
  for(const width of [720,365]){
   await page.setViewportSize({width,height:Math.ceil(width/2)});
   const k=width/720;
   for(const input of sources){
    const {svg}=sdk.generateDiagram(input,{theme:width===720?'dark':'light',format:'interactive-svg'});
    await page.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'));
    await page.evaluate(()=>document.documentElement.focus());
    const initial=await box(),before=await picture();
    await drag(36*k,62*k,88*k,100*k,'Alt');
    assert.notEqual(await box(),initial,input+' pan');
    assert.ok(before===await picture(),input+' pan changed construction');
    await page.keyboard.press('Home');await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    assert.equal(await box(),initial);
    await page.mouse.move(260*k,171*k);
    await page.mouse.wheel(0,-200);
    await page.waitForFunction(b=>document.documentElement.getAttribute('viewBox')!==b,initial,{timeout:1500});
    const zoomed=await box();
    if(!input.startsWith('fn')&&!input.startsWith('waves')){
     await drag(35*k,65*k,100*k,130*k);
     assert.ok(before!==await picture(),input+' background orbit');
     assert.equal(await box(),zoomed);
    }
    await page.keyboard.press('Home');await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    assert.equal(await box(),initial);
    assert.ok(before===await picture(),input+' reset');
    console.log(width,input);
   }
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
