'use strict'
const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const sample=rows=>sdk.sampleDrawing('model();n=steps(1,0,3);'+rows+';P=dot(n,0);show(P)',.5).observations
const v=sample('a=list(2,7,3);k=calc(0);advance(n,put(a,k,item(a,k)+k),set(k,k+1))').values
assert.deepEqual(v.a,[2,8,5])
assert.throws(()=>sample('a=list(2,7);advance(1,put(a,2,3))'),/Write index/)
const picked=sample('A=dot(-1,2);B=dot(1,4);Q=pickPoint(1,A,B);M=meanPoint(A,B)').objects
assert.deepEqual(picked.Q.points,[[1,4,0]])
assert.deepEqual(picked.M.points,[[0,3,0]])
assert.throws(()=>sample('A=dot(0,0);B=pickPoint(1,A)'),/Point index/)
const opt=sample('S=sites(-1,-1,2,-1,2,0,0,1,-1,1);K=maximize(S,cos(pi/2),1);M=meanPoint(K)').objects
assert.deepEqual(opt.M.points,[[-.5,1,0]])
const ranked=sample('data=list(2,1,1,4);order=orderBy(data);first=calc(find(data,1));missing=calc(find(data,3));advance(1,replace(data,1,0))').values
assert.deepEqual(ranked.order,[1,2,0,3])
assert.deepEqual(ranked.data,[2,0,0,4])
assert.equal(ranked.first,1)
assert.equal(ranked.missing,-1)
const closed=sample('A=dot(0,0);B=dot(2,0);I=interval(A,B,.1,closed)').objects.I
assert(closed.lines[1][0][0]>0&&closed.lines[2][0][0]<2)
assert.throws(()=>sample('a=calc(2);ensure(less(a,1))'),/Condition failed/)
assert.equal(sample('O=dot(1,1);L=symbolTag(O,n,0,0,A,B,C,D)').objects.L.caption.text,'D')
assert.throws(()=>sample('O=dot(1,1);L=symbolTag(O,n,0,0,A,B)'),/symbol index/)
assert.equal(sample('a=calc(2);O=dot(1,1);L=symbolTag(O,0,0,0,n,a)').objects.L.caption.text,'n')
assert.equal(sample('a=calc(2);O=dot(1,1);L=symbolTag(O,1,0,0,n,a)').objects.L.caption.text,'a')
const repeated=sdk.sampleDrawing('model();n=steps(0,0,1);a=list(0,1);each(i,a,P_i=dot(i,n),T_i=symbolTag(P_i,i,0,.2,i,j));show(P_0,P_1,T_0,T_1)',0)
assert.equal(repeated.observations.objects.T_0.caption.text,'i')
