// Some invalid scientific assertions are perfectly valid drawing commands.
// Exercise both parser diagnostics and separate, brief-specific falsifiers.
const assert=require('node:assert/strict');
const path=require('node:path');
const sdk=path.resolve(process.argv[2]||'sdk');
const {sampleDrawing}=require(path.join(sdk,'motion.cjs'));
const {readStudy}=require(path.join(sdk,'studies.cjs'));
const sample=(source,t=0)=>sampleDrawing(source,t).observations;
function reject(id,source,pattern){
 assert.throws(()=>sample(source),error=>{
  console.log(id,error.message);
  return pattern.test(error.message);
 });
}
const stale=sample('O=(0,0);H=(0,3.1);B=(1,3.1);L=(-3,0);R=(3,0);line(H,B);circle(O,3);view(-5,5,-5,5)');
assert(stale.points.H[1]>3&&stale.points.L[1]!==stale.points.H[1]);
reject('N02','A=(-1,0);B=(1,0);P=slide(A,B,1.5)',/fraction in \[0,1\]/);
const plane=sample('space();P=(1,2,3);H=plane(0,0,1,0);F=(1,2,0);segment(P,F);slide(H,-3,3)',.75);
assert(Math.abs(plane.offset-plane.points.F[2]-3)<1e-8);
reject('N04','space();P=(1,2,3);H=plane(0,0,0,1);F=foot(P,H)',/nonzero/);
for(const x of [1,2]){
 const {A,B}=sample('A=('+x+','+x*x+');B=('+(x+1)+','+x*x+');line(A,B);view(-1,5,-1,6)').points;
 assert.notEqual((B[1]-A[1])/(B[0]-A[0]),2*x);
}
reject('N06','riemann([0,0,1],0,1,0)',/Unknown drawing command riemann/);
const phasors=sample(readStudy('cycle-science-phasors').replace('vector(O,B)','vector(A,Sum)')).points;
assert.equal(Math.hypot(...phasors.O.map((x,i)=>x-phasors.A[i])),2);
assert(1.5*Math.sin(55*Math.PI/180)>1);
reject('N08','refract(55,1.5,1)',/Unknown drawing command refract/);
const machine=sample(readStudy('cycle-graph-parity').replace('final(E)','final(O)'));
const start=machine.nodes.find(n=>n.initial);
assert(!start.final&&machine.nodes.find(n=>n.id===machine.edges.find(e=>e.from===start.id&&e.label==='1').to).final);
reject('N10','graph();layer(A);A->G',/node: G/);
const paired=sample('data();paired();y("Y","",0,160);row("A",120,110);row("B",126,118);row("C",125,0);row("D",120,118)');
assert.equal(paired.differences.filter(v=>v!==null).length,4);
assert.equal(paired.differences[2],-125);
reject('N12','data();box();x("X","",10,30);row("B",15,21,18,17,24)',/ordered/);
console.log('Six false drawings detected by external assertions. N06 and N08 lack specialized diagnostics.');
