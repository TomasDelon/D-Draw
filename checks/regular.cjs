const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('../sdk/node_modules/playwright');
const pack=path.resolve(process.argv[2]||'sdk');
const sdk=require(pack),out='output/patterns';
const source=fs.readFileSync(path.join(pack,'examples/verification/star.dd'),'utf8').trim();
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({offline:true});
  const errors=[];page.on('pageerror',err=>errors.push(err.message));
  for(const [width,theme] of [[365,'light'],[720,'dark']]){
   await page.setViewportSize({width,height:Math.ceil(width*9/16)});
   await page.goto(require('node:url').pathToFileURL('sdk/output/studio/index.html').href);
   for(const format of ['static-svg','interactive-svg','animated-svg']){
    const result=await page.evaluate(a=>window.dd.compile(...a),[source,format,theme]);
    assert.ok(result.svg===sdk.createRevision(source,result.options).artifact);
    const {manifest,artifact}=sdk.createRevision(source,{format,theme});
    const svg=sdk.shareRevision(manifest,artifact);
    assert.equal(sdk.recoverRevision(svg).manifest.source.input,source);
    if(theme==='dark')fs.writeFileSync(out+'/'+format.split('-')[0]+'.svg',svg);
   }
   for(const format of ['interactive-svg','animated-svg']){
    const {svg}=sdk.generateDiagram(source,{theme,format});
    const url='data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64');
    if(theme==='dark'&&format==='interactive-svg')fs.writeFileSync(out+'/Star.html','<!doctype html><meta charset=utf-8><title>Heptagram</title><style>body{margin:0;background:#101010}iframe{display:block;width:100%;aspect-ratio:16/9;border:0}</style><iframe title="Rotate the heptagram" src="'+url+'"></iframe>');
    await page.goto(url);
    if(format==='interactive-svg'){
     const marker=page.locator('.halo');
     await marker.waitFor({timeout:3000});
     const b=await marker.boundingBox();
     await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();
     await page.mouse.move(width*.8,width*.29,{steps:10});await page.mouse.up();
     const {P}=await page.evaluate(()=>document.documentElement.mathDiagram.snapshot().observations.points);
     assert.ok(P[0]>2.9&&Math.abs(Math.hypot(...P)-3)<1e-8);
    }else{
     const drift=await page.evaluate(()=>{
      const svg=document.documentElement;svg.pauseAnimations();
      const [rim,star]=[...svg.querySelectorAll('polygon')].map(p=>p.animatedPoints);
      let max=0;
      for(let i=0;i<=144;i++){
       svg.setCurrentTime(16*i/144);
       for(let j=0;j<7;j++){
        const a=rim.getItem(2*j%7),b=star.getItem(j);
        max=Math.max(max,Math.hypot(a.x-b.x,a.y-b.y));
       }
      }
      return max;
     });
     assert.ok(drift<.01);console.log(width,theme,'max shared vertex drift',drift);
    }
   }
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(err=>{console.error(err.stack.slice(0,400));process.exitCode=1});
