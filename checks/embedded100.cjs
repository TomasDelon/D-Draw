const assert=require('node:assert/strict');
const {chromium,firefox,webkit}=require('../sdk/node_modules/playwright');
const sdk=require(require('node:path').resolve(process.argv[2]||'sdk'));
const source='A=(0,0);B=(6,0);P=slide(A,B,.2).above;segment(A,B).muted;names(P);move(P,.8);time(2)';
(async()=>{
 for(const engine of [chromium,firefox,webkit]){
  const browser=await engine.launch();
  try{
   for(const width of [365,640]){
    const page=await browser.newPage({offline:true,viewport:{width,height:360}});
    const svg=sdk.createRevision(source,{format:'animated-svg',theme:'light'}).artifact;
    assert.doesNotMatch(svg,/<script/);
    const url='data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64');
    for(const embed of [false,true]){
     await page.goto(embed?'data:text/html,'+encodeURIComponent('<body style="margin:0"><img style="display:block;width:100%" src="'+url+'">'):url);
     const xs=[];
     for(let i=0;i<8;i++){
      await page.waitForTimeout(137);
      const png=await page.screenshot();
      const [point,label]=await page.evaluate(async data=>{
       const img=new Image();img.src='data:image/png;base64,'+data;await img.decode();
       const canvas=document.createElementNS('http://www.w3.org/1999/xhtml','canvas');
       canvas.width=img.width;canvas.height=img.height;
       const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
       const {width:w,height:h}=img,rgba=ctx.getImageData(0,0,w,h).data;
       function center(y0,y1){
        let sum=0,n=0;
        for(let y=Math.round(y0*w/640);y<Math.round(y1*w/640);y++)for(let x=0;x<w;x++){
         const k=(y*w+x)*4;
         if(rgba[k+2]-rgba[k]>22&&rgba[k+1]-rgba[k]>20){sum+=x;n++}
        }
        return sum/n;
       }
       return [center(178,187),center(153,177)];
      },png.toString('base64'));
      assert.ok(Math.abs(point-label)<4,JSON.stringify({width,embed,point,label}));
      xs.push(point);
     }
     assert.ok(Math.max(...xs)-Math.min(...xs)>width*.15);
     console.log(engine.name(),width,embed?'image':'direct','8 moving label frames');
    }
    await page.close();
   }
  }finally{await browser.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
