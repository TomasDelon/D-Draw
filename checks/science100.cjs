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
for(const [source,terms] of [
 ['waves(1,1,odd(5))',Array.from({length:5},(_,i)=>[1/(2*i+1),2*i+1,0])],
 ['waves(2,1,term(1,5,90),term(1,5.5,90))',[[1,5,Math.PI/2],[1,5.5,Math.PI/2]]]
]){
 const frame=sdk.sampleDrawing(source,.8),o=frame.observations;
 assert.equal(sdk.createRevision(source,{format:'static-svg'}).artifact,frame.svg);
 assert.ok(o.spectrumVisible&&o.gains.every(g=>g===1));
 assert.deepEqual(o.magnitudes,terms.map(([a])=>a));
 const sum=terms.reduce((s,[a,f,p])=>s+a*Math.sin(2*Math.PI*f*o.time+p),0);
 assert.ok(Math.abs(sum-o.value)<1e-10);
}
for(const angle of [15,45,95]){
 const source='pendulum('+angle+')',sample=sdk.compileSampler(source);
 const end=sample(1).observations,start=sample(0).observations;
 for(const phase of [0,.5,1]){
  const o=sample(phase*start.period/end.time).observations;
  assert.ok(o.kinetic<1e-6&&Math.abs(o.potential-start.initialEnergy)<1e-5);
 }
 const svg=sdk.createRevision(source,{format:'animated-svg'}).artifact;
 assert.doesNotMatch(svg,/repeatCount="indefinite"/);
 assert.match(svg,/fill="freeze"/);
}
console.log('PASS harmonic and beat posters, pendulum turning points and finite playback');
