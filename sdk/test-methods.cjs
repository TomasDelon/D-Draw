const test=require('node:test'),assert=require('node:assert/strict')
const sample=source=>require('./index.cjs').sampleDrawing('model();'+source,0).observations.objects
test('Newton and bisection stop with distinct diagnostics',()=>{
 const run=(expr,method)=>sample('F=plot('+expr+',-3,3);A='+method+';show(F,A)').A
 for(const method of ['newton(F,1,16)','bisect(F,0,2,48)']){
  const a=run('x^2-2',method)
  assert.equal(a.stop,'converged')
  assert.ok(Math.abs(a.points.at(-1)[0]-Math.SQRT2)<1e-8)
 }
 assert.equal(run('x^2+1','newton(F,0,6)').stop,'zero derivative')
 assert.equal(run('x^3-2*x+2','newton(F,0,6)').stop,'cycle')
 assert.equal(run('x^2+1','newton(F,.01,6)').stop,'domain exit')
 assert.equal(run('x^2+1','bisect(F,-1,1,6)').stop,'no bracket')
 assert.equal(run('1/x','bisect(F,-1,1,6)').stop,'gap')
})
test('natural cubic spline and polynomial interpolate nonuniform knots',()=>{
 const {P,S}=sample('A=sites(-2,4,0,0,1,1,3,9);P=interpolate(A,polynomial);S=interpolate(A,spline);show(A,P,S)')
 for(const o of [P,S])assert.ok(o.residuals.every(r=>Math.abs(r)<1e-10))
 for(const [x,y] of P.lines[0])assert.ok(Math.abs(y-x*x)<1e-10)
 assert.ok(Math.abs(S.lines[0][16][1]-1)>1e-3)
 assert.throws(()=>sample('A=sites(0,0,0,1,1,2);P=interpolate(A,spline);show(P)'),/distinct/)
})
test('a linear objective selects the active supporting edge or vertex of the convex hull',()=>{
 const {E,V}=sample('A=sites(0,0,2,0,1,1,0,2);E=maximize(A,1,1);V=maximize(A,2,1);show(E,V)')
 assert.equal(E.value,2)
 assert.equal(E.points.length,2)
 assert.deepEqual(V.points,[[2,0,0]])
 assert.equal(V.value,4)
})
test('Jacobi convergence slows with poorer conditioning at the same solution',()=>{
 const run=r=>sample('M=matrix(1,'+r+','+r+',1);J=jacobi(M,1+'+r+',1+'+r+',0,0,60);show(J)').J
 const a=run(.2),b=run(.8)
 assert.ok(b.residuals[5]>a.residuals[5]*100)
 for(const j of [a,b])assert.ok(Math.hypot(...j.points.at(-1).slice(0,2).map(x=>x-1))<.00001)
 assert.equal(run(2).stop,'diverged')
})
test('one slope expression drives two independent trajectories',()=>{
 const run=x=>sample('D=directions(x-y,0,3,-2,2,9);P=dot(0,'+x+');Q=dot(0,-1.5);A=solution(D,P,48);B=solution(D,Q,48);show(D,A,B)')
 const first=run(1),second=run(-1)
 assert.deepEqual(first.B,second.B)
 assert.deepEqual(first.D,second.D)
 for(const [a,b] of first.D.lines){
  const slope=(a[0]+b[0]-a[1]-b[1])/2
  assert.ok(Math.abs((b[1]-a[1])/(b[0]-a[0])-slope)<1e-10)
 }
 for(const s of [first,second])for(const [x,y] of s.A.lines[0]){
  assert.ok(Math.abs(y-(x-1+(1+s.P.points[0][1])*Math.exp(-x)))<1e-7)
 }
 assert.throws(()=>run(3),/seed/)
})
