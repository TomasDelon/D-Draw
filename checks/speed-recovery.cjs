const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('../sdk/node_modules/playwright');
const {pathToFileURL}=require('node:url');
const sdk=require(require('node:path').resolve(process.argv[2]||'output/speed/delivery/package'));
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({offline:true});
  await page.goto(pathToFileURL('sdk/output/studio/index.html').href);
  for(const name of ['finish/candidate','fast-orbit','full-detail']){
   const old=require('../output/'+name+'/package');
   for(const input of ['sphere(1)','torus(2,.7).u(0)','surface(sin(x)*cos(y),-pi,pi)','torus(2,.7).wireframe',
    'cut(sphere(2),.4).linked','A=drag(0,0);B=(1,1);segment(A,B)','proof(triangleArea).details()',
    'fn(sin(x))',fs.readFileSync('output/full-detail/Trefoil.dd','utf8').trim()]){
    const {manifest,artifact}=old.createRevision(input,{format:'interactive-svg',theme:'dark'});
    const svg=old.shareRevision(manifest,artifact);
    assert.ok(sdk.rebuildRevision(manifest).artifact===artifact);
    assert.equal(sdk.recoverRevision(svg).manifest.revisionId,manifest.revisionId);
    assert.equal(await page.evaluate(async s=>(await window.dd.recover(s)).revisionId,svg),manifest.revisionId);
    console.log(name,input.slice(0,24),manifest.revisionId);
   }
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
