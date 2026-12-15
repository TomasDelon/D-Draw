const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('../sdk/node_modules/playwright');
const sdk=require('../sdk');
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const [width,theme] of [[365,'light'],[720,'dark']]){
   const page=await browser.newPage({offline:true,viewport:{width,height:width}});
   for(const source of [fs.readFileSync('sdk/examples/verification/squares.dd','utf8'),'A=(0,0);B=(3,0);P=drag(-3,2,-4,6,1,3);Q=nearest(P,A,B);segment(P,Q);segment(A,B);view(-5,7,-2,4)']){
    const {artifact}=sdk.createRevision(source,{format:'interactive-svg',theme});
    const url='data:image/svg+xml;base64,'+Buffer.from(artifact).toString('base64');
    await page.goto(url);
    const square=source.includes('square('),shape=sdk.expandDrawing(source).spec.shapes[1];
    if(square&&width===720)fs.writeFileSync('output/approval/side.html','<!doctype html><html><style>body{margin:0;background:#101010}iframe{border:0;width:100%;height:420px}</style><iframe src="'+url+'"></iframe></html>');
    const b=await page.locator('.halo').boundingBox();
    await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();
    for(const high of [true,false]){
     await page.mouse.move(high?width-3:3,high?3:width-3,{steps:10});
     const p=await page.evaluate(()=>document.documentElement.mathDiagram.snapshot().observations.points);
     if(square){
      assert.equal(p.C[1],high?6:1);
      const [a,b,c]=shape.points.map(id=>p[id]);
      assert.ok(Math.abs((b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1]))<1e-6);
     }else assert.deepEqual(p.Q,[high?3:0,0]);
    }
    await page.mouse.up();
   }
   const ruled="A=curve3(t,t^2,0,-1,1);B=curve3(t,2,t+2,-1,1);S=ruled(A,B);show(S)";
   const errors=[];page.on("pageerror",e=>errors.push(e.message));
   const svg=sdk.createRevision(ruled,{format:"interactive-svg",theme}).artifact;
   await page.goto("data:image/svg+xml;base64,"+Buffer.from(svg).toString("base64"));
   const image=()=>page.locator("[data-original]").innerHTML({timeout:2000});
   const before=await image();await page.mouse.move(60,80);await page.mouse.down();await page.mouse.move(135,180,{steps:4});await page.mouse.up();
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   assert.deepEqual(errors,[]);assert.ok(before!==await image());
   await page.close();console.log(width,theme,'passed');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,420));process.exitCode=1});
