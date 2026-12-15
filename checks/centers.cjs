const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('../sdk/node_modules/playwright');
const pack=path.resolve(process.argv[2]||'sdk'),sdk=require(pack),out=process.env.DDRAW_OUT||'output/100';
const read=n=>fs.readFileSync(path.join(pack,'examples/verification/'+n+'.dd'),'utf8').trim();
const cases={Euler:read('euler'),Tangents:read('tangents'),Incircle:'A=(-3,0);B=(3,0);C=drag(1,4,-5,5,1,6);I=incenter(A,B,C);triangle(A,B,C);circle(I,foot(I,A,B));H=altitude(C,A,B).extend;move(C,-4,3)',Mirror:'optics(1.5,1,25,60,1,mirror)',Series:'waves(1,1,odd(7)).details()'};
(async()=>{
 const browser=await chromium.launch();
 try{
  fs.mkdirSync(out,{recursive:true});
  const page=await browser.newPage({offline:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(require('node:url').pathToFileURL('sdk/output/studio/index.html').href);
  for(const [name,input] of Object.entries(cases))for(const theme of ['dark','light'])for(const format of ['static-svg','interactive-svg','animated-svg']){
   const result=await page.evaluate(a=>window.dd.compile(...a),[input,format,theme]);
   const expected=sdk.createRevision(input,result.options);
   assert.ok(result.svg===expected.artifact,name+' '+theme+' '+format);
   assert.equal(sdk.recoverRevision(result.portable).manifest.source.input,input);
   if(theme==='dark'){
    const {manifest,artifact}=sdk.createRevision(input,{theme,format});
    fs.writeFileSync(out+'/'+name+'-'+format.split('-')[0]+'.svg',sdk.shareRevision(manifest,artifact));
   }
  }
  for(const [name,input] of Object.entries(cases)){
   const svg=fs.readFileSync(out+'/'+name+'-interactive.svg');
   const url='data:image/svg+xml;base64,'+svg.toString('base64');
   const html='<!doctype html><meta charset=utf-8><title>'+name+'</title><style>body{margin:0;background:#101010}iframe{display:block;width:100%;aspect-ratio:16/9;border:0}</style><iframe title="'+name+'" src="'+url+'"></iframe>';
   fs.writeFileSync(out+'/'+name+'.html',html);
   for(const width of [320,365,720,1200]){
    await page.setViewportSize({width,height:Math.ceil(width*9/16)});
    await page.goto(url);
    await page.waitForFunction(()=>document.documentElement.mathDiagram,null,{timeout:3500});
    if(width===720)await page.screenshot({path:out+'/'+name+'.png'});
    if(['Mirror','Series'].includes(name))continue;
    const h=page.locator('.halo');assert.equal(await h.count(),1);
    const b=await h.boundingBox();
    await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();
    await page.mouse.move(width*.5,width*.28,{steps:5});await page.mouse.up();
    const p=await page.evaluate(()=>document.documentElement.mathDiagram.snapshot().observations.points);
    if(name==='Tangents')assert.equal(p.T,null);
    else if(name==='Euler')assert.ok(Math.abs(3*p.G[0]-2*p.O[0]-p.H[0])<1e-8);
    else assert.ok(p.I[1]>0);
   }
   console.log(name,'passed');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,480));process.exitCode=1});
