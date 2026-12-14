const assert=require('node:assert/strict');
const {classifyConeSection,generateDiagram}=require('./index.cjs');
const K='K=surface(v*cos(u),v*sin(u),v,0,2*pi,-3,3).translucent;';
for(const [plane,type,curve] of [
 [[0,0,1,1],'circle','cos(t),sin(t),1,0,2*pi'],
 [[-1,0,2,2],'ellipse','2/3+4*cos(t)/3,2*sin(t)/sqrt(3),4/3+2*cos(t)/3,0,2*pi'],
 [[-1,0,1,1],'parabola','(t^2-1)/2,t,(t^2+1)/2,-2,2'],
 [[1,0,0,1],'hyperbola','1,sinh(t),cosh(t),-1.6,1.6'],
 [[1,0,0,0],'intersecting-lines','0,t,t,-3,3'],
 [[1,0,-1,0],'line','t,0,t,-3,3'],
 [[0,0,1,0],'point',null]
]){
 for(const scale of [-7,1,1e-12,1e120])assert.equal(classifyConeSection(plane.map(v=>v*scale)),type);
 if(!curve)continue;
 const branches=[curve];
 if(type==='hyperbola')branches.push('1,sinh(t),-cosh(t),-1.6,1.6');
 if(type==='intersecting-lines')branches.push('0,-t,t,-3,3');
 const source=K+branches.map((c,i)=>'C'+i+'=curve3('+c+');').join('')+'show(K,C0'+(branches.length>1?',C1':'')+')';
 assert.match(generateDiagram(source,{format:'interactive-svg'}).svg,/<script/);
 const {geometry}=require('./index.cjs').sampleDrawing(source,0).observations;
 for(const curve of geometry.objects.slice(1)){
  const point=require('../engine/src/equations.js').parameterization(curve);
  const [lo,hi]=curve.u;
  for(let i=0;i<=100;i++){
   const [x,y,z]=point(lo+(hi-lo)*i/100),[a,b,c,d]=plane;
   assert.ok(Math.abs(x*x+y*y-z*z)<1e-10);
   assert.ok(Math.abs(a*x+b*y+c*z-d)<1e-10);
  }
 }
}
assert.throws(()=>classifyConeSection([0,0,0,1]));
assert.equal(classifyConeSection([3,4,5,7]),'parabola');
