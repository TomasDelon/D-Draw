const assert=require('node:assert/strict');
const {chromium}=require('../sdk/node_modules/playwright');
const sdk=require(require('node:path').resolve(process.argv[2]||'sdk'));
const base='A=drag(-2,0,-4,-1,-1,1);B=drag(2,0,1,4,-1,1);C=(0,3);triangle(A,B,C);G=centroid(A,B,C);names().joint';
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const [width,theme] of [[365,'light'],[720,'dark']]){
   const page=await browser.newPage({offline:true,viewport:{width,height:460}});
   const {artifact}=sdk.createRevision(base,{theme,format:'interactive-svg'});
   await page.goto('data:image/svg+xml;base64,'+Buffer.from(artifact).toString('base64'));
   const stats=await page.evaluate(async()=>{
    const svg=document.documentElement,api=svg.mathDiagram;
    const rects=()=>[...svg.querySelectorAll('text')].filter(n=>n.getBoundingClientRect().width&&/^[ABCG]$/.test(n.textContent)).map(n=>n.getBoundingClientRect());
    const sizes=rects().map(b=>[b.width,b.height]);
    const states=new Set();let misses=0,total=0;
    for(let i=0;i<625;i++){
     const [a,b,c,d]=[1,5,25,125].map(k=>Math.floor(i/k)%5/4);
     api.setParameters({AX:-4+3*a,AY:-1+2*b,BX:1+3*c,BY:-1+2*d});
     await new Promise(requestAnimationFrame);const boxes=rects();states.add(boxes.map(r=>r.x+','+r.y).join('|'));
     if(boxes.length!==4||boxes.some(r=>!r.width))throw Error('Missing letters '+boxes.length);
     if(boxes.some((p,j)=>boxes.slice(j+1).some(q=>p.left<q.right&&q.left<p.right&&p.top<q.bottom&&q.top<p.bottom)))misses++;
     total++;
    }
    return {sizes,total,misses,states:states.size};
   });
   console.log(width,theme,JSON.stringify(stats));assert.equal(stats.misses,0);assert.equal(stats.states,625);
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
