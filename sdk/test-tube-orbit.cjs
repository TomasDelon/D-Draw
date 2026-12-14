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
     // Batching preserves each quadrilateral and its ink. Compare the full
     // multiset in thousandths of a viewBox unit, including duplicates.
     const quads=(paths,scale)=>{
      const result=[];
      for(const path of paths){
       const ink=path.getAttribute('fill');
       if(path.getAttribute('stroke')!==ink)throw Error('Stroke differs from fill');
       for(const face of path.getAttribute('d').split('M').slice(1)){
        const nums=face.match(/-?[0-9.]+/g).map(x=>Math.round(x*scale));
        if(nums.length!==8)throw Error('Expected quadrilateral');
        result.push(ink+' '+nums.join(' '));
       }
      }
      return result.sort();
     };
     const paths=document.querySelectorAll('[data-original] path[d]');
     if(!paths.length||paths.length>=expected.length)return ['unbatched',paths.length];
     for(const path of paths){
      if(!path.getClientRects().length)return ['hidden'];
      if(Math.abs(path.parentNode.transform.baseVal.getItem(0).matrix.a-.001)>1e-8)return ['scale'];
     }
     const actual=quads(paths,1),reference=quads(expected,1000);
     if(reference.length!==3840||actual.length!==3840)return [reference.length,actual.length];
     for(let i=0;i<actual.length;i++)if(actual[i]!==reference[i])return [i,actual[i],reference[i]];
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
