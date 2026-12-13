// Browser geometry for visible text and point markers on actual rendered frames.
const assert=require('node:assert/strict');
const {chromium}=require('../sdk/node_modules/playwright');
const {readStudy,keys}=require('../sdk/studies.cjs');
const {drawingSampler}=require('../sdk/motion.cjs');
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const page=await browser.newPage({offline:true});
  await page.setContent('<style>body{margin:0}svg{display:block;width:640px;height:360px}</style><main></main>');
  const results=[];
  for(const key of keys){
   const sampler=drawingSampler(readStudy(key));
   const frames=Array.from({length:25},(_,i)=>sampler.sample(i/24).svg);
   const report=await page.evaluate(frames=>{
    const main=document.querySelector('main');
    let labels=0,dots=0;
    const problems={};
    const issue=msg=>problems[msg]=(problems[msg]||0)+1;
    const hits=(a,b)=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1;
    for(const frame of frames){
     main.innerHTML=frame;
     const svg=main.firstChild;
     const boxes=selector=>Array.from(svg.querySelectorAll(selector),el=>{
      const r=el.getBoundingClientRect();
      return {text:el.textContent,...r.toJSON()};
     }).filter(b=>b.width&&b.height);
     const text=boxes('text');
     const points=boxes('circle').filter(b=>b.width<=10);
     labels+=text.length;dots+=points.length;
     for(const box of [...points,...text]){
      if(box.left<-.1||box.right>640.1||box.top<-.1||box.bottom>360.1)issue('outside '+(box.text||'point'));
     }
     for(const [i,label] of text.entries()){
      for(const other of text.slice(i+1))if(hits(label,other))issue(label.text+' overlaps '+other.text);
      for(const pt of points)if(hits(label,pt))issue(label.text+' overlaps marker');
     }
    }
    return {labels,dots,problems};
   },frames);
   results.push({key,...report});
  }
  const failures=results.filter(r=>Object.keys(r.problems).length);
  console.log(JSON.stringify({version:browser.version(),frames:keys.length*25,labels:results.reduce((a,r)=>a+r.labels,0),dots:results.reduce((a,r)=>a+r.dots,0),failures},null,2));
  assert.equal(failures.length,0);
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
