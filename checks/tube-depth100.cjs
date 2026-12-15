const assert=require('node:assert/strict');
const {chromium}=require('../sdk/node_modules/playwright');
const sdk=require(require('node:path').resolve(process.argv[2]||'sdk'));
const {Scene3D,camera}=require('../engine/src/geometry3d.js');
const {addEquationTube}=require('../engine/src/equation-tube.js');
const source='curve3(sin(t),sin(2*t),.04*t,0,20*pi).tube(.035)';
const mesh=new Scene3D();
addEquationTube(mesh,t=>[Math.sin(t),Math.sin(2*t),.04*t],[0,20*Math.PI],.035);
const center=[0,1,2].map(j=>{
 const values=mesh.samples.map(p=>p[j]);return (Math.min(...values)+Math.max(...values))/2;
});
const shift=p=>p.map((x,j)=>x-center[j]);
const scale=132/Math.max(...mesh.samples.map(p=>Math.hypot(...shift(p))));
function crossings(a,b){
 const cam=camera({azimuth:a*Math.PI/180,elevation:b*Math.PI/180});
 const cells=new Map();
 for(const [index,f] of mesh.faces.entries()){
  const points=f.points.map(p=>cam.coordinates(shift(p)).map((v,i)=>i===2?v:v*scale+(i?150:260)));
  const keyOfFace=points.flatMap(([x,y])=>[Math.round(x*1000),Math.round(y*1000)]).join(" ");
  const depth=points.reduce((s,p)=>s+p[2],0)/4;
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  for(let x=Math.floor(Math.min(...xs));x<Math.max(...xs);x++)for(let y=Math.floor(Math.min(...ys));y<Math.max(...ys);y++){
   const sides=points.map(([u,v],j)=>{
    const [r,s]=points[(j+1)%4];
    return ((x+.5-u)*(s-v)-(y+.5-v)*(r-u))/Math.hypot(s-v,r-u);
   });
   if(!sides.every(k=>k>.4)&&!sides.every(k=>k<-.4))continue;
   const key=y*520+x;
   if(!cells.has(key))cells.set(key,[]);
   cells.get(key).push({depth,keyOfFace,ring:index>>4});
  }
 }
 return [...cells].filter(([,hits])=>hits.length>1&&hits.some(h=>Math.abs(h.ring-hits[0].ring)>4)).map(([k,hits])=>[k,hits.sort((p,q)=>q.depth-p.depth).map(h=>h.keyOfFace)]);
}
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({offline:true,viewport:{width:520,height:300}});
  const load=async(a,b,format)=>{
   const svg=sdk.createRevision(source+'.view('+a+','+b+')',{theme:'dark',format}).artifact;
   await page.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'));
  };
  for(const [dx,dy] of [[-100,-125],[28,-78],[-44,51]]){
   const a=-40-dx/110*180/Math.PI,b=58+dy/105*180/Math.PI;
   const probes=crossings(a,b);
   assert.ok(probes.length>10);
   await load(a,b,'static-svg');
   const expected=await page.screenshot();
   const still=await page.evaluate(()=>[...document.querySelectorAll('path[d]')].flatMap(p=>p.getAttribute('d').split('M').slice(1).map(d=>d.match(/-?[0-9.]+/g).map(x=>Math.round(x*1000)).join(' '))));
   const staticRanks=new Map(still.map((key,i)=>[key,i]));
   await load(-40,58,'interactive-svg');
   await page.mouse.move(260,150);await page.mouse.down();await page.mouse.move(260+dx,150+dy);await page.mouse.up();
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const live=await page.screenshot();
   const order=await page.evaluate(()=>[...document.querySelectorAll('[data-original] path[d]')].flatMap(p=>p.getAttribute('d').split('M').slice(1).map(d=>d.match(/-?\d+/g).join(' '))));
   const ranks=new Map(order.map((key,i)=>[key,i]));
   for(const [,hits] of probes){
    assert.ok(hits.every(key=>staticRanks.has(key)));
    assert.ok(hits.slice(1).every(key=>staticRanks.get(key)<staticRanks.get(hits[0])),'closest overlapping quad must paint last in static SVG');
    assert.ok(hits.every(key=>ranks.has(key)));
    assert.ok(hits.slice(1).every(key=>ranks.get(key)<ranks.get(hits[0])),'closest overlapping quad must paint last');
   }
   const delta=await page.evaluate(async({pngs,probes})=>{
    const images=await Promise.all(pngs.map(async data=>{
     const image=new Image();image.src='data:image/png;base64,'+data;await image.decode();
     const canvas=document.createElementNS('http://www.w3.org/1999/xhtml','canvas');
     canvas.width=520;canvas.height=300;
     const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
     return ctx.getImageData(0,0,520,300).data;
    }));
    return probes.map(([k])=>Math.max(...[0,1,2].map(j=>Math.abs(images[0][4*k+j]-images[1][4*k+j]))));
   },{probes:dx===-100?[[88*520+336],...probes]:probes,pngs:[expected,live].map(p=>p.toString('base64'))});
   if(dx===-100)assert.ok(delta[0]<5);
   console.log(a,b,delta.length,'probes',delta.filter(x=>x>20).length,'large differences',Math.max(...delta));
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
