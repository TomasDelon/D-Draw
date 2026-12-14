const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('../sdk/node_modules/playwright');
const pack=path.resolve(process.argv[2]||'sdk');
const sdk=require(pack);
const out=path.resolve(process.argv[3]||'output/compose');
fs.mkdirSync(out,{recursive:true});
const src=fs.readFileSync(path.join(pack,'examples/verification/medians.dd'),'utf8').trim();
const other='A=(-2,0);B=(4,0);C=drag(0,3,-4,6,1,4);triangle(A,B,C);H=altitude(C,A,B).below.dash.secondary;median(C,A,B).tertiary;M=mid(C,H);names();move(C,6,4)';
const nested='A=(0,0);B=(4,0);P=drag(1,2);Q=mid(mid(A,B),P);segment(P,mid(A,B));names();move(P,2,3)';
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({offline:true});
  await page.goto(require('node:url').pathToFileURL('sdk/output/studio/index.html').href);
  for(const input of [src,other,nested])for(const theme of ['dark','light'])for(const format of ['static-svg','interactive-svg','animated-svg']){
   const compiled=await page.evaluate(args=>window.dd.compile(...args),[input,format,theme]);
   const expected=sdk.createRevision(input,compiled.options);
   assert.ok(compiled.svg===expected.artifact,format+' '+theme);
   assert.equal(sdk.recoverRevision(compiled.portable).manifest.source.input,input);
   if(input!==src||theme!=='dark')continue;
   const {manifest,artifact}=sdk.createRevision(src,{format,theme});
   const svg=sdk.shareRevision(manifest,artifact);
   fs.writeFileSync(path.join(out,format.split('-')[0]+'.svg'),svg);
   if(format==='interactive-svg')fs.writeFileSync(path.join(out,'Medians.html'),
    '<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><title>Three medians</title><style>body{margin:0;background:#101010}iframe{display:block;width:100%;aspect-ratio:16/9;border:0}</style><iframe title="Triangle medians and centroid" src="data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')+'"></iframe>');
  }
  console.log('18 Studio and SDK compilations matched and recovered');
 }finally{await browser.close()}
})().catch(err=>{console.error(err.stack.slice(0,400));process.exitCode=1});
