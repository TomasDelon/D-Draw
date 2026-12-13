// Exercise the actual offline SVG runtime, including boundary values.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {generateDiagram} = require('./generation.cjs');
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-9, a+' != '+b);

async function main(){
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const page = await browser.newPage({viewport:{width:640,height:440}});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    async function open(spec){
      const url='https://math-diagrams.test/short.svg';
      const {svg}=generateDiagram(spec);
      await page.route(url,r=>r.fulfill({contentType:'image/svg+xml',body:svg}),{times:1});
      await page.goto(url);
      await page.waitForFunction(()=>document.documentElement.mathDiagram,{},{timeout:5000});
      return page.evaluate(()=>document.documentElement.mathDiagram.snapshot().observations);
    }
    const change=patch=>page.evaluate(p=>document.documentElement.mathDiagram.setParameters(p).observations,patch);
    const vector=await open(require('./examples/vector-short.json'));
    assert.deepEqual(vector.projection,[3,0]);
    assert.deepEqual(vector.residual,[0,4]);
    for(const angle of [0,Math.PI/4,Math.PI/2]){
      const {u,projection:p,residual:r}=await change({angle});
      near(p[0]+r[0],3); near(p[1]+r[1],4); near(r[0]*u[0]+r[1]*u[1],0);
    }
    const section=await open(require('./examples/section-short.json'));
    near(section.area,3*Math.PI);
    near((await change({height:2})).radius,0);
    near((await change({height:0})).area,4*Math.PI);
    const parabola=await open({...require('./examples/parabola-short.json'),at:[-1,1]});
    near(parabola.secantSlopes[1],0);
    near((await change({P:1})).secantSlopes[1],1);
    await open(require('./examples/oscillator.json'));
    const handle=page.locator('#canvas .halo').first();
    const box=await handle.boundingBox();
    const startX=box.x+box.width/2,startY=box.y+box.height/2;
    await page.mouse.move(startX,startY);
    await page.mouse.down();
    const offsets=[];
    for(let step=1;step<=60;step++){
      await page.mouse.move(startX+step*6,startY);
      offsets.push(await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>{
        const n=document.querySelector('[data-label-id="point-P"]');
        const anchor=n.getAttribute('data-label-anchor').split(' ').map(Number);
        const m=n.getCTM();
        const point=new DOMPoint(...anchor).matrixTransform(n.parentNode.getCTM());
        resolve([m.e-point.x,m.f-point.y]);
      }))));
    }
    await page.mouse.up();
    assert.ok((await page.evaluate(()=>document.documentElement.mathDiagram.snapshot().parameters.P))>4);
    const jump=Math.max(...offsets.slice(1).map(([x,y],i)=>Math.hypot(x-offsets[i][0],y-offsets[i][1])));
    console.log('Largest sampled label offset change in 60 drag steps:',jump);
    assert.ok(jump<8);
    for(let i=0;i<=24;i++){
      const x=2*Math.PI*i/24;
      const {points,slopes}=await change({P:x});
      near(points.P[1],Math.cos(x)); near(slopes.P,-Math.sin(x));
    }
    await open(require('./examples/parabola-short.json'));
    const motion=await page.evaluate(async()=>{
      const api=document.documentElement.mathDiagram;
      const label=document.querySelector('[data-label-id="point-P"]');
      const x=()=>label.getBoundingClientRect().x;
      const start=x();
      api.setParameters({P:-1});
      const animation=()=>label.getAnimations().find(a=>a.id==='label-placement');
      const first=animation();
      first.pause();
      first.currentTime=first.effect.getTiming().duration/2;
      const middle=x();
      api.setParameters({P:1.5});
      const second=animation();
      second.pause();
      second.currentTime=0;
      const interrupted=x();
      second.finish();
      return {start,middle,interrupted,end:x()};
    });
    assert.ok(motion.middle<motion.start-10 && motion.end>motion.start);
    assert.ok(Math.abs(motion.middle-motion.interrupted)<1,JSON.stringify(motion));
    await page.emulateMedia({reducedMotion:'reduce'});
    await change({P:0});
    assert.equal(await page.evaluate(()=>document.getAnimations().some(a=>a.id==='label-placement')),false);
    assert.deepEqual(errors,[]);
    console.log('PASS',browser.version(),'projection, section, secant limit and oscillator');
  } finally {await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
