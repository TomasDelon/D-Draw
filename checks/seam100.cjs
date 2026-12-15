const assert=require('node:assert/strict');
const {chromium}=require('../sdk/node_modules/playwright');
const sdk=require(process.env.DDRAW_SDK||'../output/100/build/package');
const {execFileSync}=require('node:child_process');
const source=require('../sdk/studies.cjs').readStudy('twisted-band');
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({offline:true,viewport:{width:520,height:300},deviceScaleFactor:2});
  for(const theme of ['light','dark'])for(const width of [.7,.45]){
   const input=source.replaceAll('.7',String(width))+'.view(0,90)';
   const svg=sdk.createRevision(input,{theme,format:'static-svg'}).artifact;
   // Seen from +z the seam projects to x=260 on the lower side of the band.
   const pairs=new Map();
   for(const [,d] of svg.matchAll(/<path d="([^"]+)" data-material/g)){
    const corners=d.match(/-?[\d.]+/g).map(Number);
    for(let i=0;i<8;i+=2){
     const j=(i+2)%8;
     if(corners[i]!==260||corners[j]!==260||corners[i+1]<=150||corners[j+1]<=150)continue;
     const key=[corners[i+1],corners[j+1]].sort((a,b)=>a-b).join(',');
     pairs.set(key,(pairs.get(key)||0)+1);
    }
   }
   assert.equal(pairs.size,24);assert.ok([...pairs.values()].every(n=>n===2));
   await page.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'));
   const raw=execFileSync('ffmpeg',['-v','error','-i','pipe:0','-pix_fmt','rgb24','-f','rawvideo','-'],{input:await page.screenshot(),maxBuffer:3e6});
   const ys=[...pairs.keys()].flatMap(k=>k.split(',').map(Number));
   for(let y=Math.ceil(2*Math.min(...ys))+2;y<2*Math.max(...ys)-2;y++)for(const x of [519,520]){
    const i=3*(y*1040+x);
    assert.ok(Math.abs(raw[i]-raw[i+2])>4,'background at seam '+x+','+y);
   }
   console.log(theme,width,'24 paired edges and continuous color at seam');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
