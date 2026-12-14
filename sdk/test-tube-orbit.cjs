const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createRevision,shareRevision}=require('./index.cjs');
const source='curve3((2+cos(3*t))*cos(2*t),(2+cos(3*t))*sin(2*t),sin(3*t),0,2*pi).tube(.2).view(-40,58)';
function render(input,format){
 const {manifest,artifact}=createRevision(input,{theme:'dark',format});
 return shareRevision(manifest,artifact);
}
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const width of [365,728]){
   const page=await browser.newPage({offline:true,viewport:{width,height:460}});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto('data:image/svg+xml;base64,'+Buffer.from(render(source,'interactive-svg')).toString('base64'));
   const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
   async function check(input){
    await settle();
    const result=await page.evaluate(xml=>{
     const expected=new DOMParser().parseFromString(xml,'image/svg+xml').querySelectorAll('path');
     const actual=document.querySelectorAll('[data-original] path');
     if(expected.length!==3840||expected.length!==actual.length)return [expected.length,actual.length];
     for(let i=0;i<actual.length;i++){
      if(!actual[i].getClientRects().length)return ['hidden',i];
      for(const key of ['d','fill','stroke']){
       const a=actual[i].getAttribute(key),b=expected[i].getAttribute(key);
       if(a!==b)return [i,key,a,b];
      }
     }
    },render(input,'static-svg'));
    assert.equal(result,undefined,JSON.stringify(result));
   }
   await check(source);
   await page.mouse.move(160,230);await page.mouse.down();
   await page.mouse.move(233,95,{steps:5});await settle();
   const a=-40-73/110*180/Math.PI,b=58-135/105*180/Math.PI;
   await check(source.replace('-40,58',a+','+b));
   await page.mouse.up();
   await check(source.replace('-40,58',a+','+b));
   await page.keyboard.press('Home');await check(source);
   for(let i=0;i<3;i++){await page.keyboard.press('m');await settle()}
   await check(source);
   await page.keyboard.press('ArrowRight');await check(source.replace('-40,58','-55,58'));
   assert.deepEqual(errors,[]);
   console.log(width,'all faces match static projection after orbit, reset, material cycle and keyboard turn');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
