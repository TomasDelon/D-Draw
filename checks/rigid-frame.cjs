// One construction, the same coordinate checks in every editable export.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('../sdk/node_modules/playwright');
const {pathToFileURL}=require('node:url');
const sdk=require(path.resolve(process.argv[2]||'sdk'));
const root=path.resolve('output/frames'),file=n=>path.join(root,n);
fs.mkdirSync(root,{recursive:true});
const source=fs.readFileSync('sdk/examples/verification/rectangle.dd','utf8').trim();
const rules=require('../sdk/examples/verification/rectangle.json');
const close=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);
for(const mode of ['static','animated','interactive']){
 const r=sdk.createRevision(source,{format:mode+'-svg',theme:'dark'});
 const svg=sdk.shareRevision(r.manifest,r.artifact);
 const recovered=sdk.recoverRevision(svg);
 assert.equal(recovered.manifest.source.input,source);
 assert.ok(sdk.checkDrawing(recovered.manifest.source.input,rules,{samples:145}).ok);
 fs.writeFileSync(file(mode+'.svg'),svg);
 if(mode==='interactive'){
  fs.writeFileSync(file('Rectangle.html'),'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Rigid rotation</title><style>body{margin:0}iframe{display:block;width:100%;aspect-ratio:16/9;border:0}</style><iframe title="Drag the blue corner to rotate the rectangle" src="data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')+'"></iframe>');
 }else assert.doesNotMatch(svg,/<script/);
}
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const width of [365,720]){
   const page=await browser.newPage({offline:true,viewport:{width,height:Math.ceil(width*9/16)}});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   for(const name of ['interactive.svg','Rectangle.html']){
    await page.goto(pathToFileURL(file(name)).href);
    const frame=name.endsWith('.html')?page.frames()[1]:page.mainFrame();
    const handle=frame.locator('.halo[data-link="A"]');
    await handle.waitFor({timeout:5000});
    assert.equal(await frame.locator('.halo').count(),1);
    const state=()=>frame.evaluate(()=>document.documentElement.mathDiagram.snapshot().observations.points);
    const box=await handle.boundingBox();
    const [x,y]=await frame.evaluate(()=>{
     const c=document.querySelector('#canvas circle[stroke-dasharray]');
     const p=new DOMPoint(c.cx.baseVal.value,c.cy.baseVal.value-c.r.baseVal.value*1.1).matrixTransform(c.getScreenCTM());
     return [p.x,p.y];
    });
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
    await page.mouse.down();await page.mouse.move(x,y,{steps:10});await page.mouse.up();
    const pts=await state();
    for(const {at:[id,,[u,v]]} of rules.filter(r=>r.at)){
     close(pts[id][0],u,.07);close(pts[id][1],v,.07);
    }
    await page.keyboard.press('Escape');
    close((await state()).A[0],5*Math.cos(Math.PI/10));
    console.log(width,name,'constrained drag, dependent corners and reset');
   }
   await page.goto(pathToFileURL(file('animated.svg')).href);
   const max=await page.evaluate(()=>{
    const svg=document.documentElement;
    svg.pauseAnimations();
    const p=svg.querySelector('polygon'),c=svg.querySelector('circle[stroke-dasharray]');
    const r=c.r.baseVal.value,x=c.cx.baseVal.value,y=c.cy.baseVal.value;
    let max=0;
    for(let i=0;i<=144;i++){
     svg.setCurrentTime(8*i/144);
     const t=Math.PI/10+2*Math.PI*i/144;
     const a=Math.cos(t),b=Math.sin(t);
     [[1,0],[-.6,.8],[-1,0],[.6,-.8]].forEach(([u,v],j)=>{
      const q=p.animatedPoints.getItem(j);
      max=Math.max(max,Math.hypot(q.x-x-r*(u*a-v*b),q.y-y+r*(u*b+v*a)));
     });
    }
    return max;
   });
   assert.ok(max<.1,'maximum playback deviation '+max);
   console.log(width,'145 playback phases, maximum SVG coordinate error',max);
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
