const assert=require('node:assert/strict');
const {sampleDrawing,createRevision,shareRevision,recoverRevision}=require('./index.cjs');
const beat='oscillation(cos(t/2),7*t/2,15)';
const damp='oscillation(exp(-t/6),3*t,15)';
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-10,[x,y]);
for(let i=0;i<=144;i++){
 const t=15*i/144;
 const a=sampleDrawing(beat,i/144).observations;
 near(a.value,(Math.cos(3*t)+Math.cos(4*t))/2);
 near(a.bounds[0],Math.cos(t/2));near(a.bounds[1],-Math.cos(t/2));
 const b=sampleDrawing(damp,i/144).observations;
 near(b.value,Math.exp(-t/6)*Math.cos(3*t));
 assert.ok(Math.abs(b.value)<=b.bounds[0]);
}
const rose='polar(cos(3*t))';
const obs=q=>sampleDrawing(rose,q).observations;
near(obs(1/6).radius,-1);
near(obs(1/6).point[0],-.5);near(obs(1/6).point[1],-Math.sqrt(3)/2);
near(obs(1/12).radius,0);
near(obs(1).point[0],1);
const bell='gaussian(0,1,1)';
const mass=(s,t)=>sampleDrawing(s,t).observations;
near(mass(bell,0).probability,0);
near(mass(bell,1).probability,.6826894921370859);
const wide=mass('gaussian(3,2,2)',1);
near(wide.probability,.9544997361036416);
assert.deepEqual(wide.interval,[-1,7]);
near(wide.peak,.19947114020071635);
assert.throws(()=>mass('gaussian(0,0,1)',0),/deviation/);
const cubic='derivative((x^3-3*x)/2,-2.2,2.2)';
for(const t of [0,.25,.5,.75,1]){
 const {x,value,slope}=mass(cubic,t);
 near(x,4.4*t-2.2);near(value,(x*x*x-3*x)/2);near(slope,1.5*(x*x-1));
}
near(mass('derivative(sin(x),-pi,pi)',.5).slope,1);
assert.throws(()=>mass('derivative(1/(x-.125),-1,1)',0),/smooth/);
const extrema='derivative(x^3-3*x,-2.08,2.08).extrema().details()';
const turning=mass(extrema,.25).extrema;
assert.deepEqual(turning.map(p=>p.kind),['maximum','minimum']);
near(turning[0].x,-1);near(turning[0].value,2);
near(turning[1].x,1);near(turning[1].value,-2);
assert.deepEqual(mass('derivative(x^3,-1,1).extrema()',.3).extrema,[]);
assert.throws(()=>mass('derivative(abs(x-.123),-1,1).extrema()',0),/smooth/);
for(const input of [beat,damp,rose,bell,cubic,extrema]){
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const r=createRevision(input,{format}),svg=shareRevision(r.manifest,r.artifact);
  assert.equal(recoverRevision(svg).manifest.source.input,input);
  if(format!=='interactive-svg')assert.doesNotMatch(svg,/<script/);
  if(format==='animated-svg')assert.doesNotMatch(svg,/repeatCount="indefinite"/);
 }
}
for(const bad of ['polar(1/(t-.17))','oscillation(1,100*t,20)','oscillation(1,2,-1)','gaussian(0,1,6)']){
 assert.throws(()=>mass(bad,0),RangeError);
}
console.log('PASS linked signals, signed branches, probability, symbolic derivatives and extrema');

// Retain the prior authoring routes alongside the new direct forms.
for(const w of [4,5]){
 const old='waves(2*pi,0,term(.5,3/(2*pi),90),term(.5,'+w+'/(2*pi),90)).details()';
 for(const q of [.05,.2,.5]){
  const a=mass(old,q),t=2*Math.PI*q;
  near(a.time,t);near(a.value,(Math.cos(3*t)+Math.cos(w*t))/2);
  near(a.endpoint[1],a.value);near(a.beatFrequency,(w-3)/(2*Math.PI));
 }
}
