#!/usr/bin/env node
// Independent, offline viewport audit. Run from repository root with the local browser environment.
const assert = require('node:assert/strict');
const { chromium } = require('../sdk/node_modules/playwright');
const { generateDiagram } = require('../sdk');
const cases = [
  ['classic', 'sphere'],
  ['lab', 'tangentPlane((x^2-y^2)/2,-2,2,-2,2,1,1,45,2)'],
  ['spatial', 'sphere(1)'],
  ['tube', 'curve3((2+cos(3*t))*cos(2*t),(2+cos(3*t))*sin(2*t),sin(3*t),0,2*pi).tube(.2).view(-40,58)'],
];
const settle = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
(async () => {
 const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH});
 let failures = 0;
 try {
  const context = await browser.newContext({offline:true, viewport:{width:720,height:420}, hasTouch:true});
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  const problems = [];
  page.on('pageerror', e => problems.push(e.message));
  const check = (name, fn) => fn().then(() => console.log('PASS', name), e => { failures++; console.log('FAIL',name, e.message.replace(/\n/g,' ')); });
  for (const [family, input] of cases) {
   const {svg} = generateDiagram(input,{format:'interactive-svg'});
   const open = async () => { await page.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')); await settle(page); };
   const box = () => page.evaluate(() => { const r=document.documentElement; const v=r.querySelector('#md-viewport'); return (v||r).getAttribute('viewBox').split(/[ ,]+/).map(Number); });
   const snapshot = () => page.evaluate(() => document.documentElement.mathDiagram?.snapshot?.() || document.documentElement.mathDiagrams?.snapshot?.() || null);
   const zoom = async dy => {await page.mouse.move(360,210); await page.mouse.wheel(0,dy); await settle(page);};
   const dbl = async (x,y) => {await page.mouse.dblclick(x,y); await settle(page);};
   const background = () => page.evaluate(() => { for(let y=35;y<385;y+=5) for(let x=5;x<715;x+=5) {const n=document.elementFromPoint(x,y); if(n && (n===document.documentElement || n.id==='canvas' || n.id==='md-viewport' || (n.localName==='rect' && (n.getAttribute('fill')==='transparent' || n.parentNode===document.documentElement || n.parentNode.id==='canvas')))) return [x,y];} return null; });
   const touch = async (type, points) => {await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))}); await settle(page);};
   await check(`${family}: zoom limits and background fit`,async()=>{
    await open(); const initial=await box();
    for(let i=0;i<8;i++) await zoom(-4000);
    const high=await box(); assert.ok(Math.abs(initial[2]/high[2]-4)<.001,`maximum ${initial[2]/high[2]}`);
    await page.keyboard.press('='); await settle(page); assert.ok(Math.abs((await box())[2]-high[2])<.001,'keyboard exceeds limit');
    const bg=await background();
    if(bg)await dbl(...bg);
    else{
     // When the object fills the viewport, keep object double-click inert.
     await page.keyboard.press('0');await settle(page);
    }
    assert.ok(Math.abs((await box())[2]-initial[2])<.001,'camera fit failed at maximum zoom');
    for(let i=0;i<8;i++) await zoom(4000);
    assert.ok(Math.abs(initial[2]/(await box())[2]-1)<.001,`minimum ${initial[2]/(await box())[2]}`);
    const bg2=await background(); assert.ok(bg2,'no clickable background at minimum zoom'); await dbl(...bg2); assert.ok(Math.abs((await box())[2]-initial[2])<.001,'background did not fit after zoom out');
   });
   await check(`${family}: shape double click preserves zoom`,async()=>{
    await open(); await zoom(-300); const before=await box();
    const hit=await page.evaluate(()=>{for(let y=70;y<350;y+=3)for(let x=70;x<650;x+=3){const n=document.elementFromPoint(x,y); if(n && ['path','circle','polygon','line','ellipse'].includes(n.localName) && !n.closest('[data-handle],[data-control]'))return [x,y,n.localName];}return null});
    assert.ok(hit,'no visible shape found'); await dbl(hit[0],hit[1]);
    assert.ok(Math.abs((await box())[2]-before[2])<.001,`shape ${hit} reset zoom`);
   });
   await check(`${family}: pinch and keyboard interaction`,async()=>{
    await open(); const before=await box();
    await touch('touchStart',[[290,210]]); await touch('touchStart',[[290,210],[430,210]]);
    await touch('touchMove',[[250,210],[470,210]]); await touch('touchEnd',[]);
    const after=await box(); assert.ok(after[2]<before[2]*.9,`pinch did not zoom: ${before[2]} -> ${after[2]}`);
    await page.keyboard.press('='); await settle(page); assert.ok((await box())[2]<after[2], 'keyboard zoom did not follow pinch');
    await touch('touchStart',[[210,210]]); await touch('touchStart',[[210,210],[510,210]]);
    await touch('touchMove',[[344,210],[376,210]]); await touch('touchEnd',[]);
    assert.ok(Math.abs((await box())[2]/before[2]-1)<.001,'inward pinch exceeded opening view');
   });
   await check(`${family}: drag edits without changing zoom; detail restored`,async()=>{
    await open(); await zoom(-160); const before=await box(), state=await snapshot();
    const scene=()=>page.evaluate(()=>{const n=document.querySelector('[data-lab],[data-original],#md-art')||document.documentElement; return {html:n.innerHTML, paths:n.querySelectorAll('path').length, quality:document.documentElement.getAttribute('data-md-quality')};});
    const first=await scene();
    await page.mouse.move(360,210); await page.mouse.down(); await page.mouse.move(410,180,{steps:4}); await settle(page); const held=await scene(); await page.mouse.up(); await settle(page); const released=await scene();
    assert.ok(Math.abs((await box())[2]-before[2])<.001,'drag changed zoom');
    assert.ok(held.html!==first.html || JSON.stringify(await snapshot())!==JSON.stringify(state),'drag did not edit or orbit');
    assert.equal(held.paths,released.paths,`path count changes while held: ${held.paths} -> ${released.paths}`);
    assert.notEqual(held.quality,'preview','drag uses preview quality');
   });
  }
  if(problems.length){failures++;console.log('FAIL page errors',JSON.stringify(problems));}
  await context.close();
 } finally {await browser.close();}
 console.log(`${failures} failed checks`); if(failures) process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
