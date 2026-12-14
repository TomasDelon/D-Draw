const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const {createRevision,rebuildRevision}=require('./revision.cjs');

function revisionChecks(){
 const fixtures=[
  ['A=drag(0,0);B=(1,1);segment(A,B);names()',
   '671e630c182aafb84637149a8f6c2b495d1c463746e9c3d105369c6da07d4e06',
   '2dd2851fe93b9eac4db0e48d7486ff118b1419647bedff5908b7dbeff5004ab5'],
  ['space();A=(1,2,3);B=(0,0,0);segment(A,B);names()',
   'a0215cd53451b1a5b69bf8cea44074332ab4416146aef40d4d908d8843a9a4e4',
   'ad4bdb766c5810e7ee4bacd143bf70cd2f1c65e7b7ff6c4b352555c1784ab7b1'],
  ['space();H=plane(0,0,1,0);P=(1,2,3);F=foot(P,H);slide(H,-2,2);names(F)',
   'f30fef04c8cf4206fc587dd82cb2bed75b4b0a078adfe9e73cd25665d127bc6d',
   '72e799785ed8436daf581557526a529ced1adbb0f728be0307d33350e82c8a44']
 ];
 for(const [source,still,live] of fixtures){
  for(const [format,expected] of [['static-svg',still],['interactive-svg',live]]){
   // Recover the recorded emitter even when new exports have a different viewport.
   const pin=require('../checks/fixtures/labels-338164e.json').find(m=>m.source.input===source&&m.artifact.format===format);
   const {artifact}=rebuildRevision(pin);
   const actual=require('node:crypto').createHash('sha256').update(artifact).digest('hex');
   assert.equal(actual,expected);
  }
 }
 for(const source of [
  'A=drag(0,0);symbol(A,x_1/2);move(A,1,0)',
  'space();H=plane(0,0,1,0);A=(1,2,3);F=foot(A,H);slide(H,-2,2);symbol(F,z_1)'
 ]){
  for(const format of ['static-svg','interactive-svg','animated-svg']){
   const revision=createRevision(source,{format});
   assert.deepEqual(rebuildRevision(revision.manifest),revision);
  }
 }
 assert.throws(()=>createRevision('A=drag(0,0);symbol(A,a//b)'),/Expected a symbol/);
 assert.throws(()=>createRevision('space();A=(0,0,0);symbol(A,x,diagonal)'),/Expected above/);
}

async function run(){
 revisionChecks();
 const browser=await chromium.launch();
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ddraw-labels-'));
 try{
  const page=await browser.newPage({viewport:{width:320,height:400}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  async function load(source,format='interactive-svg'){
   const svg=createRevision(source,{format}).artifact;
   const file=path.join(tmp,'drawing.svg');
   fs.writeFileSync(file,svg);
   await page.goto(pathToFileURL(file).href);
  }
  await load('A=drag(0,0).above;symbol(A,x_1);x(A)');
  const base=page.locator('[data-label-id="symbol-A-0"]');
  const sub=page.locator('[data-label-id="symbol-A-1"]');
  assert.equal(await base.textContent({timeout:1500}),'x');
  assert.equal(await sub.textContent(),'1');
  const baseBox=await base.boundingBox(),subBox=await sub.boundingBox();
  assert.ok(subBox.x>baseBox.x&&subBox.y>baseBox.y&&subBox.height<baseBox.height);
  async function planarFrame(id,unrelated=[]){
   return page.evaluate(({id,unrelated})=>{
    const box=el=>{const b=el.getBoundingClientRect();return [b.x,b.y,b.right,b.bottom]};
    const root=document.documentElement;
    const glyphs=[...root.querySelectorAll('[data-label-id^="symbol-'+id+'-"]')];
    const ink=glyphs.map(box),point=root.querySelector('circle[data-link="'+id+'"]:not(.halo)');
    const p=box(point),offset=[ink[0][0]-(p[0]+p[2])/2,ink[0][1]-(p[1]+p[3])/2];
    const borders=box(root);
    for(const [x,y,right,bottom] of ink){
     if(x<borders[0]||y<borders[1]||right>borders[2]||bottom>borders[3])throw Error('Glyph outside SVG');
     for(const key of unrelated){
      const segment=root.querySelector('line[data-link="'+key+'"]'),[a,b,c,d]=box(segment);
      if(x<c+1&&right>a-1&&y<d+1&&bottom>b-1)throw Error('Glyph intersects '+key);
     }
    }
    return {offset,text:glyphs.map(n=>n.textContent).join(''),readout:root.querySelector('#md-readout')?.textContent?.trim()};
   },{id,unrelated});
  }
  const jump=frames=>Math.max(...frames.slice(1).map((frame,i)=>Math.hypot(...frame.offset.map((n,j)=>n-frames[i].offset[j]))));
  await load('A=(-3,0).hide;B=(3,0).hide;P=slide(A,B,.1).above;X=(-1,-2).hide;Y=(-1,.15).hide;C=(1,-2).hide;D=(1,.15).hide;segment(A,B);segment(X,Y);segment(C,D);L=segment(X,C);symbol(P,x_1);symbol(L,1/2,below);x(P);view(-4,4,-3,2)');
  const handle=await page.locator('#canvas .halo').first().boundingBox();
  const x=handle.x+handle.width/2,y=handle.y+handle.height/2,slide=[];
  await page.mouse.move(x,y);
  await page.mouse.down();
  for(let i=0;i<=24;i++){
   await page.mouse.move(x+i*5,y);
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   slide.push(await planarFrame('P',['shape-1','shape-2','shape-3']));
  }
  await page.mouse.up();
  assert.ok(slide.every(frame=>frame.text==='x1'&&frame.offset[1]<0));
  assert.match(slide[0].readout,/−2\.40/);
  assert.notEqual(slide[0].readout,slide.at(-1).readout);
  assert.ok(jump(slide)<.01);
  const fractionTop=await page.locator('[data-label-id="symbol-L-0"]').boundingBox();
  const fractionBottom=await page.locator('[data-label-id="symbol-L-1"]').boundingBox();
  assert.ok(fractionTop.y+fractionTop.height<fractionBottom.y);
  await load('space();A=(1,2,1);B=(-2,0,0);L=segment(A,B);symbol(A,x_1,above);symbol(L,1/2,below)');
  const orbit=[],capture=()=>page.evaluate(()=>{
   const root=document.documentElement;
   const box=el=>{const b=el.getBBox();return [b.x,b.y,b.width,b.height]};
   const glyphs=[...root.querySelectorAll('[data-label-id]')].sort((a,b)=>a.getAttribute('data-label-id').localeCompare(b.getAttribute('data-label-id'))).map(el=>[el.textContent,...box(el)]);
   const anchor=[...root.querySelectorAll('circle')][0];
   const offset=glyphs[0]?.slice(1,3).map((v,i)=>v-Number(anchor.getAttribute(i?'cy':'cx')));
   const line=root.querySelector('polyline');
   const endpoints=line?.getAttribute('points')?.split(' ').map(pair=>pair.split(',').map(Number));
   const lineOffset=glyphs[2]&&endpoints?.length===2?glyphs[2].slice(1,3).map((v,i)=>v-(endpoints[0][i]+endpoints[1][i])/2):null;
   return {glyphs,offset,lineOffset};
  });
  const scene=page.locator('svg');
  await scene.focus();
  for(let i=0;i<=24;i++){
   orbit.push(await capture());
   if(i<24)await page.keyboard.press('ArrowRight');
  }
  assert.deepEqual(orbit[0].glyphs.map(g=>g[0]),['x','1','1','2']);
  for(const frame of orbit){
   assert.ok(frame.offset[1]<0);
   assert.ok(frame.lineOffset[1]>0);
   for(const [,x,y,w,h] of frame.glyphs)assert.ok(x>=0&&y>=0&&x+w<=440&&y+h<=360);
  }
  assert.ok(orbit[0].glyphs.every((g,i)=>g.slice(1).every((n,j)=>Math.abs(n-orbit.at(-1).glyphs[i][j+1])<.001)));
  assert.ok(jump(orbit)<.001);
  const orbitLineJump=jump(orbit.map(frame=>({offset:frame.lineOffset})));
  assert.ok(orbitLineJump<.001);
  const orbitMetrics={orbitFrames:orbit.length,orbitLargestJump:jump(orbit),orbitLineJump};
  const spatialSlide='space();H=plane(0,0,1,0);A=(1,2,3).hide;F=foot(A,H).left;slide(H,-2,2);view(0,0);symbol(F,z_1)';
  await load(spatialSlide);
  await scene.focus();
  const cutting=[];
  for(let i=0;i<=40;i++){
   cutting.push(await capture());
   if(i<40)await page.keyboard.press(i<20?'ArrowDown':'ArrowUp');
  }
  assert.ok(cutting.every(frame=>frame.offset[0]<0));
  assert.ok(Math.abs(cutting[0].glyphs[0][2]-cutting[20].glyphs[0][2])>30);
  assert.ok(jump(cutting)<.001);
  // A fixed endpoint on the tangent makes the intersection a single visible point.
  await load('A=(-3,1).hide;B=(3,1).hide;O=(0,0).hide;U=intersectLine(A,B,O,1,1);V=intersectLine(A,B,O,1,-1);line(A,B);circle(O,1);symbol(U,u_1);symbol(V,1/2)','static-svg');
  const contact=await page.evaluate(()=>{
   const root=document.documentElement,transform=el=>el.transform.baseVal.getItem(0).matrix;
   const glyphs=[...root.querySelectorAll('text')].filter(el=>['u','1','2'].includes(el.textContent));
   return glyphs.map(el=>{
    const b=el.getBBox(),m=transform(el);
    return [b.x+m.e,b.y+m.f,b.x+b.width+m.e,b.y+b.height+m.f];
   });
  });
  assert.equal(contact.length,4);
  const intersects=([a,b,c,d],[x,y,z,w])=>a<z&&x<c&&b<w&&y<d;
  for(const a of contact.slice(0,2))for(const b of contact.slice(2))assert.ok(!intersects(a,b));
  await load('space();S=sphere(2);H=plane(0,0,1,0);C=cut(S,H);view(0,0);symbol(C,r_1,above)');
  await scene.focus();
  for(let i=0;i<20;i++)await page.keyboard.press('ArrowUp');
  const arcAtTangent=await page.evaluate(()=>{
   const root=document.documentElement;
   const section=root.mathDiagram.snapshot().observations;
   const ring=[...root.querySelectorAll('polygon')].find(el=>el.points.numberOfItems===96);
   const p=ring.points.getItem(0),text=root.querySelector('[data-label-id="symbol-C-0"]');
   const box=text.getBBox();
   return {radius:section.radius,separation:p.y-box.y-box.height};
  });
  assert.equal(arcAtTangent.radius,0);
  assert.ok(arcAtTangent.separation>1);
  await load('O=(0,0).hide;P=arc(O,3,0,180);swing(P,180);symbol(P,a_1,above)','animated-svg');
  const animatedArc=await page.evaluate(()=>{
   const root=document.documentElement;
   root.pauseAnimations();
   const dot=root.querySelector('circle'),base=[...root.querySelectorAll('text')].find(el=>el.textContent==='a');
   return [0,1.5,3].map(time=>{
    root.setCurrentTime(time);
    const {e,f}=base.transform.animVal.getItem(0).matrix;
    const x=dot.cx.animVal.value,y=dot.cy.animVal.value;
    return {x,y,offset:[e-x,f-y]};
   });
  });
  assert.ok(animatedArc[0].x>animatedArc[1].x&&animatedArc[1].x>animatedArc[2].x);
  assert.ok(animatedArc[1].y<animatedArc[0].y);
  assert.ok(jump(animatedArc)<.01&&animatedArc[0].offset[1]<0);
  await load(spatialSlide,'animated-svg');
  const moving=await page.evaluate(()=>{
   const root=document.documentElement,text=root.querySelector('text');
   root.pauseAnimations();
   root.setCurrentTime(0);
   const from=text.y.animVal.getItem(0).value;
   root.setCurrentTime(1.5);
   return Math.abs(from-text.y.animVal.getItem(0).value);
  });
  assert.ok(moving>30);
  console.log(JSON.stringify({slideFrames:slide.length,slideLargestJump:jump(slide),...orbitMetrics,spatialSlideFrames:cutting.length,spatialSlideLargestJump:jump(cutting)}));
  assert.deepEqual(errors,[]);
 }finally{
  await browser.close();
  fs.rmSync(tmp,{recursive:true,force:true});
 }
}
run().catch(error=>{console.error(error);process.exitCode=1});
