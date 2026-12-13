// Fixed seed. Check geometric equations independently of the projection code.
const assert=require('node:assert/strict');
const path=require('node:path');
const {drawingSampler}=require(path.resolve(process.argv[2]||'sdk','motion.cjs'));
let seed=196609,count=0,worst=0,frames=0;
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const vector=()=>Array.from({length:3},()=>Math.floor(15*random())-7);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
function close(a,b){
 const error=Math.abs(a-b);
 assert.ok(error<1e-7,a+' vs '+b);
 worst=Math.max(worst,error);
 count++;
}
function frame({svg}){
 const coords=Array.from(svg.matchAll(/ points="([^"]+)"/g),m=>m[1]).join(' ').split(' ');
 for(const pair of coords){
  const [x,y]=pair.split(',').map(Number);
  assert.ok(x>=2&&x<=438&&y>=2&&y<=358,pair);
 }
 frames++;
}
for(let n=0;n<128;){
 const a=vector(),b=vector(),p=vector(),d=Math.floor(random()*5)-2;
 if(dot(a,a)*dot(b,b)-dot(a,b)**2<4)continue;
 n++;
 const q=drawingSampler('space();H=plane('+a+','+d+');K=plane('+b+',1);meet(H,K);P=('+p+');F=foot(P,H)').sample(0);
 frame(q);
 const {line:{origin,direction},points:{F}}=q.observations;
 close(dot(a,origin),d);close(dot(b,origin),1);close(dot(a,direction),0);close(dot(b,direction),0);
 close(dot(direction,direction),1);close(dot(a,F),d);
 for(let i=0;i<3;i++)close(F[i]-p[i],a[i]*(d-dot(a,p))/dot(a,a));
 const sampler=drawingSampler('space();S=sphere(3);H=plane('+a+','+d+');cut(S,H).radius');
 for(let i=0;i<=24;i++){
  const sample=sampler.sample(i/24);
  frame(sample);
  const {center,normal,radius,area,offset}=sample.observations;
  close(dot(normal,normal),1);close(dot(center,normal),offset);
  close(dot(center,center)+radius*radius,9);close(area,Math.PI*radius**2);
  if(!i)close(dot(a,center),d);
 }
}
for(const input of ['cube(2)','pyramid(2,3).fill','surface(bowl,2)','surface(saddle,3)','helix(1,2,8)']){
 const sampler=drawingSampler('space();'+input);
 for(let i=0;i<=96;i++)frame(sampler.sample(i/96));
}
console.log(JSON.stringify({planePairs:128,frames,comparisons:count,worst}));
