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
    for(let i=0;i<=24;i++){
      const x=2*Math.PI*i/24;
      const {points,slopes}=await change({P:x});
      near(points.P[1],Math.cos(x)); near(slopes.P,-Math.sin(x));
    }
    assert.deepEqual(errors,[]);
    console.log('PASS',browser.version(),'projection, section, secant limit and oscillator');
  } finally {await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
