const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('../sdk/node_modules/playwright');
const {pathToFileURL}=require('node:url');
const sdk=require(process.env.DDRAW_SDK||'../output/100/build/package');
(async()=>{
 const browser=await chromium.launch();
 try{
  const viewport={width:365,height:430},studio=await browser.newPage({offline:true,viewport}),page=await browser.newPage({offline:true,viewport});
  await studio.goto(pathToFileURL('sdk/output/studio/index.html').href);
  await studio.waitForSelector('#preview>*');
  const results=[];
  for(const author of ['terra','sol']){
   const grades=require('../output/finish/grading/candidate/'+author+'/assessment.json');
   for(const [key,grade] of Object.entries(grades)){
    if(!/cropp|clip|365/i.test(grade.reason))continue;
    const {source,mode}=require('../output/finish/trials/candidate/'+author+'/'+key+'.json');
    const format=mode+'-svg';
    const {artifact}=sdk.createRevision(source,{format});
    const url='data:image/svg+xml;base64,'+Buffer.from(artifact).toString('base64');
    const row={key,format};
    for(const embedded of [false,true]){
     await page.goto(embedded?'data:text/html,'+encodeURIComponent('<style>body{margin:0}img{max-width:100%;height:auto}</style><img src="'+url+'">'):url);
     row[embedded?'image':'direct']=await page.evaluate(()=>{
      const r=document.querySelector('img,svg'),b=r.getBoundingClientRect();
      return [b.x,b.width,b.height];
     });
    }
    await studio.evaluate(({source,format})=>{
     document.querySelector('#preview').replaceChildren();
     document.getElementById('source').value=source;
     document.querySelector('[data-mode="'+format+'"]').click();
    },{source,format});
    const preview=studio.locator('#preview>*');
    await preview.waitFor({timeout:3000});
    row.studio=await preview.evaluate(n=>{const b=n.getBoundingClientRect();return [b.x,b.width,b.height]});
    for(const [x,w,h] of [row.direct,row.image,row.studio])assert.ok(x>=-1&&w>0&&x+w<=366&&h>0,JSON.stringify(row));
    results.push(row);
   }
  }
  fs.writeFileSync('output/100/narrow.json',JSON.stringify(results,null,2));
  console.log(results.length,'retired cases fit 365px in all three hosts');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,320));process.exitCode=1});
