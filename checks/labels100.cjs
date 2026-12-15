const assert=require('node:assert/strict');
const {chromium}=require('../sdk/node_modules/playwright');
const sdk=require(process.env.DDRAW_SDK||'../output/100/build/package');
const sweep='O=(0,0);A=on(O,2,0);B=rotate(A,90);circle(O,2);R=segment(O,A);C=segment(A,B);symbol(R,r);symbol(C,c);spin(A);time(6)';
const contact='O=(0,0);X=(0,0);Y=(0,4);A=slide(X,Y,0);B=shift(A,1,0).hide;circle(O,3);line(A,B);L=intersectLine(A,B,O,3,-1);R=intersectLine(A,B,O,3,1);names(L,R);move(A,0,4);time(6)';
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const theme of ['light','dark']){
   const p=await browser.newPage({offline:true,viewport:{width:640,height:360}});
   async function load(s,format='animated-svg'){
    const {artifact}=sdk.createRevision(s,{format,theme});
    await p.goto('data:image/svg+xml;base64,'+Buffer.from(artifact).toString('base64'));
   }
   await load(sweep);
   const report=await p.evaluate(()=>{
    const svg=document.documentElement;svg.pauseAnimations();
    const lines=[...svg.querySelectorAll('line')],labels=[...svg.querySelectorAll('text')];
    const start=[],last=[];let jump=0,offset=0;
    for(let i=0;i<145;i++){
     svg.setCurrentTime(i/24);
     for(const [j,l] of lines.entries()){
      const x=(l.x1.animVal.value+l.x2.animVal.value)/2,y=(l.y1.animVal.value+l.y2.animVal.value)/2;
      const t=labels[j],m=t.getCTM();
      if(getComputedStyle(t).stroke!=='none')throw Error('Outlined label');
      if(!i)start.push([m.e-x,m.f-y]);
      else jump=Math.max(jump,Math.hypot(m.e-last[j][0],m.f-last[j][1]));
      offset=Math.max(offset,Math.hypot(m.e-x-start[j][0],m.f-y-start[j][1]));
      last[j]=[m.e,m.f];
     }
    }
    return {count:lines.length,jump,offset};
   });
   console.log(theme,report);assert.equal(report.count,2);assert.ok(report.jump<4&&report.offset<.1);
   await load(contact);
   const hits=await p.evaluate(()=>{
    const svg=document.documentElement;svg.pauseAnimations();
    return Array.from({length:145},(_,i)=>{
     svg.setCurrentTime(i/24);
     const visible=[...svg.querySelectorAll('text')].filter(n=>getComputedStyle(n).visibility==='visible').map(n=>n.getBoundingClientRect());
     return visible.length===0?'missing':visible.length===2&&(visible[0].right<visible[1].left||visible[1].right<visible[0].left)?'separate':'overlap';
    });
   });
   assert.ok(hits.includes('missing')&&!hits.includes('overlap')&&hits[0]==='separate'&&hits[144]==='separate');
   await load('A=(0,0);B=(4,0);segment(A,B);symbol(A,x_1);symbol(B,1/2)','static-svg');
   const boxes=await p.evaluate(()=>{
    const nodes=[...document.querySelectorAll('text')],prime=nodes[0].cloneNode();
    prime.textContent='′';nodes[0].parentNode.appendChild(prime);
    return [...nodes,prime].map(n=>[n.textContent,n.getBBox().width,n.getBBox().height]);
   });
   assert.ok(boxes.length===5&&boxes.every(([,w,h])=>w>0&&h>0));
   console.log(theme,JSON.stringify(boxes));await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,320));process.exitCode=1});
