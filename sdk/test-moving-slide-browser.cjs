const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const sdk=require(path.resolve(process.argv[2]||__dirname));
const example=fs.readFileSync(path.join(__dirname,'examples/verification/similar.dd'),'utf8').trim();
const close=(v,n,tol=1e-6)=>assert.ok(Math.abs(v-n)<tol,v+' vs '+n);
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const width of [365,720]){
   const page=await browser.newPage({offline:true,viewport:{width,height:Math.ceil(width*9/16)}});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const load=async(source,format='interactive-svg')=>{
    const {manifest,artifact}=sdk.createRevision(source,{format,theme:width===365?'light':'dark'});
    await page.goto('data:image/svg+xml;base64,'+Buffer.from(sdk.shareRevision(manifest,artifact)).toString('base64'));
    if(format==='interactive-svg')await page.waitForFunction(()=>document.documentElement.mathDiagram!==undefined,null,{timeout:3500});
   };
   const state=()=>page.evaluate(()=>document.documentElement.mathDiagram.snapshot().observations.points);
   const patch=values=>page.evaluate(v=>{document.documentElement.mathDiagram.setParameters(v)},values);
   const handle=id=>page.locator('.halo[data-link="'+id+'"]');
   const center=async id=>{const box=await handle(id).boundingBox();return [box.x+box.width/2,box.y+box.height/2]};
   const drag=async(id,x,y)=>{
    await page.mouse.move(...await center(id));await page.mouse.down();
    await page.mouse.move(x,y,{steps:8});await page.mouse.up();
    assert.deepEqual(errors,[]);
   };
   const verify=async t=>{
    const {B,C,P,Q}=await state();
    for(let i=0;i<2;i++){close(P[i],B[i]*t);close(Q[i],C[i]*t)}
   };
   await load(example);await verify(.58);
   assert.equal(await page.locator('.halo').count(),2);
   await page.mouse.move(width*.52,width*.31);
   await page.mouse.wheel(0,-95);
   await page.waitForFunction(()=>document.documentElement.mathDiagram.snapshot().viewport.zoom>1,null,{timeout:2500});
   const [bx,by]=await center('B');
   await drag('B',bx-width*.045,by-width*.036);
   assert.ok((await state()).B[0]<7.8);
   await verify(.58);
   await patch({BX:7,BY:1});await verify(.58);
   const [x,y]=await center('B');
   await drag('P',x+20,y+20);await verify(.86);
   await drag('P',width*.12,y+40);await verify(.2);
   await patch({PT:.4});await verify(.4);
   await assert.rejects(patch({PT:.95}),/outside bounds/);await verify(.4);
   await page.locator('[data-control="P"][data-kind="handle"]').first().press('ArrowRight',{timeout:2000});
   assert.ok((await state()).P[0]>2.8);
   await page.keyboard.press('Escape');await verify(.58);
   await load('A=(0,0);B=drag(2,0,-2,2,-1,1);P=slide(A,B,.25);segment(A,B)');
   await patch({PT:.375,BX:0});assert.equal(await handle('P').count(),0);
   close((await state()).P[0],0);
   await patch({BX:-2});close((await state()).P[0],-.75);
   await load(example+';lock()');
   const target=await center('B');
   await drag('P',target[0],target[1]);
   const locked=await state();
   const k=8-locked.B[0];
   assert.ok(k>.01&&k<=1);
   await verify(.58+.24*k);
   await load(example,'animated-svg');
   const worst=await page.evaluate(()=>{
    const svg=document.documentElement;svg.pauseAnimations();
    const [outer,inner]=svg.querySelectorAll('polygon');
    let max=0;
    for(let i=0;i<=96;i++){
     svg.setCurrentTime(8*i/96);
     const t=.7-.12*Math.cos(2*Math.PI*i/96);
     const o=outer.animatedPoints.getItem(0);
     for(const j of [1,2]){
      const a=outer.animatedPoints.getItem(j),b=inner.animatedPoints.getItem(j);
      max=Math.max(max,Math.hypot((b.x-o.x)-t*(a.x-o.x),(b.y-o.y)-t*(a.y-o.y)));
     }
    }
    return max;
   });
   assert.ok(worst<.01,'projection error '+worst);
   assert.deepEqual(errors,[]);await page.close();
   console.log(width,'drag, keyboard, collapse, reversal, lock and playback',worst);
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
