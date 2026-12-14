const assert=require('node:assert/strict'),path=require('node:path');
const sdk=require(path.resolve(process.argv[2]||'sdk'));
for(const order of [1,2,3,4,5]){
 const sample=sdk.compileSampler('fn(sin(x),-3,3).tangent(.3).taylor('+order+')');
 for(let i=0;i<97;i++){
  const {x,coefficients}=sample(i/96).observations;
  assert.equal(coefficients.length,order+1);
  let factorial=1;
  for(let k=0;k<=order;k++){
   if(k)factorial*=k;
   assert.ok(Math.abs(coefficients[k]-Math.sin(x+k*Math.PI/2)/factorial)<1e-5);
  }
 }
}
for(const radius of [1,2.5])for(const turns of [1,3]){
 const sample=sdk.compileSampler('locus(cycloid,'+radius+','+turns+')');
 const omega=2*Math.PI*turns/6,speed=radius*omega;
 for(let i=1;i<96;i++){
  const t=i/96,dt=.000001,a=sample(t-dt).observations,b=sample(t+dt).observations;
  const [vx,vy]=a.tracer.map((x,j)=>(b.tracer[j]-x)/(12*dt));
  const theta=t*6*omega;
  assert.ok(Math.abs(vx-speed*(1-Math.cos(theta)))<1e-7);
  assert.ok(Math.abs(vy-speed*Math.sin(theta))<1e-7);
  if(i*turns%96===0)assert.ok(Math.hypot(vx,vy)<1e-7);
 }
}
console.log('PASS 485 moving Taylor centers and 380 cycloid velocities, including contact');
