// Check real SVG transforms, including points arbitrarily close to view edges.
const {chromium}=require('../sdk/node_modules/playwright');
const {generateDiagram}=require('../sdk/generation.cjs');
const assert=require('node:assert/strict');
const cases=[
 'P=drag(0,0,-1,1,-1,1).left;view(-1,1,-1,1);names();move(P,-1,0)',
 'A=drag(0,0);B=(-1,0);C=shift(A,0,.3);D=shift(A,0,-.3);path(C,A,D);segment(B,A);view(-1,1,-.4,.4);flight(A,1,0,0);names(A)'
];
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:640,height:360}});
  const load=(source,format)=>page.goto('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(generateDiagram(source,{format}).svg));
  for(const source of cases){
   await load(source,'animated-svg');
   const deltas=await page.evaluate(()=>{
    const svg=document.documentElement;
    svg.pauseAnimations();
    const label=svg.querySelector('text'),dot=label.previousElementSibling;
    return Array.from({length:601},(_,i)=>{
     svg.setCurrentTime(i/100);
     const m=label.getCTM();
     return [m.e-dot.cx.animVal.value,m.f-dot.cy.animVal.value];
    });
   });
   const [x,y]=deltas[0];
   assert.ok(Math.abs(Math.hypot(x,y)-15)<.01);
   if(source.startsWith('P='))assert.equal(x,-15);
   const worst=Math.max(...deltas.map(([u,v])=>Math.hypot(u-x,v-y)));
   assert.ok(worst<.01,'label offset drift '+worst);
   console.log('PASS',deltas.length,'animation times, maximum offset drift',worst);
  }
  for(const side of ['','.left','.right']){
   await load('A=(0,-2).hide;B=(0,2).hide;Center=mid(A,B)'+side+';segment(A,B);names()','static-svg');
   const gap=await page.evaluate(()=>{
    const dot=document.querySelector('circle').getBoundingClientRect();
    const text=document.querySelector('text').getBoundingClientRect();
    return Math.max(dot.left-text.right,text.left-dot.right);
   });
   assert.ok(gap>0,'Label covered the point for '+side);
   console.log('PASS',side||'automatic',gap,'pixels of horizontal clearance');
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
