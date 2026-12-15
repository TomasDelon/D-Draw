'use strict'
const assert=require('node:assert/strict')
const {inspectDrawing}=require('./index.cjs')
const inspect=s=>inspectDrawing(s,{details:true})
const truss=inspect('u=drag(2,.2,5.8);A=dot(0,0);B=dot(6,0);C=dot(u,4);T=truss(pin(A),roller(B),bar(A,C),bar(B,C),bar(A,B),load(C,0,-8));F=reaction(T,A,.24);G=reaction(T,B,.24);Q=reading(T,B,vertical,u);show(T,F,G,C);handle(C);panel(Q)')
assert.deepEqual(truss.motion.panels.u,[0,1])
assert.deepEqual(truss.motion.dependents.u,['C','T','F','G','Q'])
const result=inspect('model();tol=steps(2,1,5);i=choice(1,0,5);eps=calc(tol);n=calc(1);advance(7,\n set(n,n+1-less(4/n+4/(n+1),eps)));C=dot(n+i,1);N=dot(n,0);E=dot(14,eps/2);T=tag(N,i,0,.2);show(N,E,C,T);handle(E,tol);handle(C,i)')
assert.deepEqual(result.motion.variables.map(x=>x.handle),['E','C'])
assert.deepEqual(result.motion.dependents.i,['C'])
assert.deepEqual(result.motion.dependents.tol,['eps','n','C','N','E','T'])
assert.equal(result.objects.find(o=>o.id==='N').editable,false)
const grid=inspect('model();n=steps(1,0,size(data)-1);data=list(1,3,2);advance(n,swap(data,0,1));each(i,data,a_i=calc(item(data,i)),P_i=dot(i,a_i));H=dot(n,0);show(H,each(i,data,P_i));handle(H)')
assert.deepEqual(grid.motion.panels.n,[0])
assert(grid.motion.dependents.n.includes('P_2'))

// Updates read the previous round. The second panel only sees u once
// the second assignment has read a value produced in a preceding round.
const updates=(count,other)=>inspect('model();u=parameter(1,0,2);a=calc(0);b=calc(0);advance('+count+',let(v,u+1),let(w,v+1),set(a,w),set(b,'+other+'));P=dot(a,0);Q=dot(b,1);show(P);panel(Q)').motion
assert.deepEqual(updates(1,'b+1').dependents.u,['a','P'])
assert.deepEqual(updates(1,'a').panels.u,[0])
assert.deepEqual(updates(2,'a').panels.u,[0,1])
assert.deepEqual(updates(0,'a').panels.u,[])
const independent=inspect('model();u=steps(1,0,3);v=choice(2,0,3);a=list(0,0);b=list(0,0);advance(2,put(a,0,u),replace(b,0,v));p=calc(item(a,0));q=calc(item(b,0));P=dot(p,0);Q=dot(q,1);show(P,Q);handle(P,u);handle(Q,v)')
assert.deepEqual(independent.motion.dependents,{u:['a','p','P'],v:['b','q','Q']})
const overwritten=inspect('model();u=parameter(1,0,2);a=calc(u);P=dot(a,0);advance(1,set(a,0));Q=dot(a,1);show(P);panel(Q)')
assert.deepEqual(overwritten.motion.dependents.u,['P'])
assert.deepEqual(overwritten.motion.panels.u,[0])
