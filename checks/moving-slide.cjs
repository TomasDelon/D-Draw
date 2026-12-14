const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {chromium}=require('../sdk/node_modules/playwright');
const pack=path.resolve(process.argv[2]||'sdk');
const sdk=require(pack);
const out=path.resolve(process.argv[4]||'output/rail');
fs.mkdirSync(out,{recursive:true});
const source=fs.readFileSync(path.join(pack,'examples/verification/similar.dd'),'utf8').trim();
const checks=require(path.join(pack,'examples/verification/similar.json'));
const previous=process.argv[3]&&require(path.resolve(process.argv[3]));
const modes=['static-svg','interactive-svg','animated-svg'];
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({offline:true});
  await page.goto(pathToFileURL('sdk/output/studio/index.html').href);
  for(const input of [source,source+';lock()'])for(const theme of ['dark','light'])for(const format of modes){
   const result=await page.evaluate(({input,format,theme})=>window.dd.compile(input,format,theme),{input,format,theme});
   const expected=sdk.createRevision(input,result.options);
   assert.ok(result.svg===expected.artifact,'Studio mismatch '+format+' '+theme);
   assert.deepEqual(result.warnings,[]);
   assert.equal(sdk.recoverRevision(result.portable).manifest.revisionId,expected.manifest.revisionId);
  }
  console.log('12 Studio compilations match');
  for(const format of modes){
   const {manifest,artifact}=sdk.createRevision(source,{format,theme:'dark'});
   const svg=sdk.shareRevision(manifest,artifact);
   assert.ok(sdk.checkDrawing(sdk.recoverRevision(svg).manifest.source.input,checks,{samples:145}).ok);
   fs.writeFileSync(path.join(out,format.split('-')[0]+'.svg'),svg);
   if(format==='interactive-svg'){
    const html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Similar triangles</title><style>body{margin:0}iframe{display:block;width:100%;aspect-ratio:16/9;border:0}</style><iframe title="Move B or slide P along OB" src="data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')+'"></iframe>';
    fs.writeFileSync(path.join(out,'Similar.html'),html);
    await page.goto(pathToFileURL(path.join(out,'Similar.html')).href);
    const frame=page.frames()[1];
    await frame.locator('.halo[data-link="P"]').waitFor({timeout:4000});
    await frame.evaluate(()=>document.documentElement.mathDiagram.setParameters({PT:.5}));
    const {P}=await frame.evaluate(()=>document.documentElement.mathDiagram.snapshot().observations.points);
    assert.deepEqual(P,[4,-.2]);
   }
  }
  if(previous){
   const prior=[
    'A=(0,0);B=(4,0);P=slide(A,B,.25,.1,.9);segment(A,B);move(P,3,0);lock()',
    'O=(0,0);P=on(O,3,20);Q=rotate(P,-50,O);segment(P,Q);spin(P,2);lock()',
    'A=drag(0,0);B=(2,2);C=(0,2);D=(2,0);P=meet(A,B,C,D);segment(A,P);move(A,1,1)',
    fs.readFileSync(path.join(pack,'examples/verification/rectangle.dd'),'utf8').trim()
   ];
   for(const input of prior)for(const format of modes){
    const old=previous.createRevision(input,{format,theme:'dark'});
    assert.ok(sdk.rebuildRevision(old.manifest).artifact===old.artifact);
   }
   for(const format of ['html','inline-svg','interactive-svg']){
    const old=previous.createRevision(source,{format,theme:'dark'});
    assert.equal(sdk.rebuildRevision(old.manifest).manifest.revisionId,old.manifest.revisionId);
    if(format==='interactive-svg'){
     const svg=previous.shareRevision(old.manifest,old.artifact);
     await page.goto(pathToFileURL('sdk/output/studio/index.html').href);
     const recovered=await page.evaluate(s=>window.dd.recover(s),svg);
     assert.equal(recovered.revisionId,old.manifest.revisionId);
    }
   }
   console.log('15 prior revisions reproduced including HTML, inline SVG and Studio recovery');
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err.message.slice(0,200));process.exitCode=1});
