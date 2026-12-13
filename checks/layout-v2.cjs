// Measure rendered labels and markers in each figure's own SVG coordinate system.
const {chromium}=require('../sdk/node_modules/playwright');
const {problems,readStudy}=require('../sdk/studies.cjs');
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const read=f=>fs.readFileSync(f,'utf8').trim();
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const page=await browser.newPage({offline:true});
  await page.setContent('<style>body{margin:0}svg{display:block}</style><main></main>');
  for(const [which,dir] of [['abc',process.argv[2]||'output/constraint/extracted/sdk'],['def',process.argv[3]||'output/v2/trial/package'],['gallery','sdk']]){
   const {drawingSampler}=require(path.resolve(dir,'motion.cjs'));
   const rows=[];
   for(const [i,{key}] of problems.entries()){
    const base='.scratch/v2/trials/'+which[i<17?0:i<34?1:2]+'/'+key.slice(-2);
    const input=which==='gallery'?readStudy(key):read(base+(fs.existsSync(base+'.fix.dd')?'.fix.dd':'.dd'));
    const sampler=drawingSampler(input);
    const frames=Array.from({length:sampler.moving?49:1},(_,i)=>sampler.sample(i/48).svg);
    const stats=await page.evaluate(frames=>{
     const main=document.querySelector('main');
     let labels=0,maxStep=0,previous=[],maxRelative=0;
     const faults={};
     const issue=k=>faults[k]=(faults[k]||0)+1;
     const hits=(a,b)=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1;
     for(const frame of frames){
      main.innerHTML=frame;
      const svg=main.firstChild,{width,height}=svg.viewBox.baseVal;
      svg.style.width=width+'px';svg.style.height=height+'px';
      const boxes=selector=>Array.from(svg.querySelectorAll(selector),el=>{
       const r=el.getBoundingClientRect();
       const prev=el.previousElementSibling;
       const marker=prev?.localName==='circle'?prev.getBoundingClientRect():null;
       return {text:el.textContent,...r.toJSON(),cx:r.x+r.width/2,cy:r.y+r.height/2,
        anchor:marker&&[marker.x+marker.width/2,marker.y+marker.height/2]};
      }).filter(b=>b.width&&b.height);
      const text=boxes('text'),points=boxes('circle').filter(b=>b.width<=10);
      labels+=text.length;
      for(const b of [...points,...text]){
       if(b.left<-.1||b.right>width+.1||b.top<-.1||b.bottom>height+.1)issue('outside '+(b.text||'point'));
      }
      for(const [i,label] of text.entries()){
       for(const other of text.slice(i+1))if(hits(label,other))issue(label.text+' overlaps '+other.text);
       for(const pt of points)if(hits(label,pt))issue(label.text+' overlaps marker');
       const last=previous[i];
       if(last&&last.text===label.text){
        const dx=label.cx-last.cx,dy=label.cy-last.cy;
        maxStep=Math.max(maxStep,Math.hypot(dx,dy));
        if(last.anchor&&label.anchor){
         const [x,y]=label.anchor;
         maxRelative=Math.max(maxRelative,Math.hypot(dx-x+last.anchor[0],dy-y+last.anchor[1]));
        }
       }
      }
      previous=text;
     }
     return {frames:frames.length,labels,maxStep:+maxStep.toFixed(2),adjacentMarkerResidual:+maxRelative.toFixed(2),faults};
    },frames);
    rows.push({key,...stats});
   }
   const failures=rows.filter(r=>Object.keys(r.faults).length);
   const report={which,version:browser.version(),frames:rows.reduce((s,r)=>s+r.frames,0),labels:rows.reduce((s,r)=>s+r.labels,0),failures,rows};
   console.log(JSON.stringify(report));
   assert.equal(rows.length,50);
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
