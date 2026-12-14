const assert=require('node:assert/strict');
const {chromium,firefox,webkit}=require('../sdk/node_modules/playwright');
const source='space()\nS=sphere(2)\nH=plane(0,.6,.8,1)\ncut(S,H).radius';
const [before,after]=['../output/v2/extracted/sdk','../output/100/build/package'].map(p=>require(p).createRevision(source,{format:'animated-svg'}).artifact);
console.log('bytes',Buffer.byteLength(before),Buffer.byteLength(after));
assert.ok(after.length<before.length*.15);
(async()=>{
 for(const engine of [chromium,firefox,webkit]){
  const browser=await engine.launch();
  try{
   const p=await browser.newPage({offline:true,viewport:{width:440,height:360}});
   async function read(svg){
    await p.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'));
    return p.evaluate(()=>{
     const root=document.documentElement;
     const ring=[...root.querySelectorAll('polygon,polyline')].find(n=>n.getAttribute('stroke')==='#1c7969'&&n.points.length>40);
     if(!ring)throw Error('Missing projected ring');
     root.pauseAnimations();
     return Array.from({length:145},(_,i)=>{
      root.setCurrentTime(i/24);
      // At zero radius Firefox exposes an identity CTM for the singular group.
      // Compose the actual SVG animation matrices in viewport units, including zero.
      let m=new DOMMatrix();
      for(let node=ring;node!==root;node=node.parentNode){
       const list=node.transform.animVal;
       for(let j=list.numberOfItems-1;j>=0;j--){
        const {a,b,c,d,e,f}=list.getItem(j).matrix;
        m=new DOMMatrix([a,b,c,d,e,f]).multiply(m);
       }
      }
      return Array.from(ring.animatedPoints,p=>[m.a*p.x+m.c*p.y+m.e,m.b*p.x+m.d*p.y+m.f]);
     });
    });
   }
   const a=await read(before),b=await read(after);
   assert.ok(Math.abs(a[0][0][1]-a[72][0][1])>5&&Math.abs(b[0][0][1]-b[72][0][1])>5);
   let max=0,worst;
   for(const [i,row] of a.entries()){
    assert.equal(row.length,b[i].length);
    for(const [j,[x,y]] of row.entries()){const d=Math.hypot(x-b[i][j][0],y-b[i][j][1]);if(d>max){max=d;worst=[i,j,[x,y],b[i][j]]}}
   }
   console.log(engine.name(),a.length*a[0].length,max,worst);
   if(max>=.01)process.exitCode=1;
  }finally{await browser.close()}
 }
})().catch(e=>{console.error(e.stack.slice(0,320));process.exitCode=1});
