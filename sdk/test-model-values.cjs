const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const sample=rows=>sdk.sampleDrawing('model();'+rows+';P=dot(a,b);show(P)',0).observations.objects.P.points[0]
assert.deepEqual(sample('a=calc(1);b=calc(2);advance(3,set(a,b),set(b,a+b))'),[5,8,0])
assert.deepEqual(sample('seq=list(2,7,9);a=calc(item(seq,1));b=calc(total(seq))'),[7,18,0])
assert(Math.abs(sample('a=root(x^2-2,0,2);b=calc(a^2)')[0]-Math.SQRT2)<1e-10)
assert.throws(()=>sample('a=root(1/x,-1,1);b=calc(2)'),/finite|residual/)
assert.throws(()=>sample('a=root(x^2+2,0,2);b=calc(2)'),/bracket/)
assert.throws(()=>sample('a=calc(1);b=calc(1);advance(300,set(a,b))'),/256/)
assert.throws(()=>sample('seq=list(1,2);a=calc(item(seq,2));b=calc(1)'),/index/)
assert.deepEqual(sample('seq=list(1,2);a=calc(choose(0,item(seq,10),3));b=calc(2)'),[3,2,0])
assert.throws(()=>sample('a=calc(1);b=calc(0);advance(1,set(a,1),set(a,0))'),/repeated/)
assert.throws(()=>sample('a=calc(0);a=calc(1);b=calc(2)'),/unique/)
assert.throws(()=>sample('a=calc(0);b=calc(0);seq=list(1,2);advance(1,swap(seq,0,2))'),/Swap index/)
const source='model();u=parameter(1,.1,2);r=root(x^2-u,0,3);P=dot(r,u);H=dot(1,0);G=trajectory(cos(t),sin(t),0,r,32);A=fan(H,G);show(A,G,P,H);handle(P)'
const session=sdk.createModelSession()
for(const power of [2,3,4,2]){
 const s=source.replace('x^2','x^'+power)
 const changed=session.update(s,.13)
 assert.equal(changed.svg,sdk.createModelSession().update(s,.13).svg)
 const {P,A,G}=sdk.sampleDrawing(s,.13).observations.objects
 assert(Math.abs(P.points[0][0]**power-P.points[0][1])<1e-10)
 assert.deepEqual(A.faces[0].slice(1),G.lines[0])
}
const invalid='model();a=root(x^2+2,0,2);P=dot(a,0);show(P)'
const diag=sdk.diagnoseDrawing(invalid)
assert.equal(diag.code,'ROOT_BRACKET')
assert.equal(invalid.slice(diag.span.start,diag.span.end),'root(x^2+2,0,2)')
const marks=sdk.sampleDrawing('model();A=dot(0,0);B=dot(4,0);L=trimEnds(A,B,.25);D=disk(A,2);T=arcArrow(A,1,0,pi/2);show(L,D,T)',0).observations.objects
assert.deepEqual(marks.L.lines[0],[[.25,0,0],[3.75,0,0]])
for(const [x,y] of marks.D.faces[0])assert(Math.abs(Math.hypot(x,y)-2)<1e-10)
assert.deepEqual(marks.T.lines[1][1],marks.T.lines[0].at(-1))
assert(marks.T.lines[1][0][0]>0&&marks.T.lines[1][2][0]>0)
const symbolic='model();n=steps(1,0,3);k=choice(2,0,4);P=dot(n,0);Q=dot(k,1);show(P,Q,tag(P,n,0,.2),tag(Q,k,0,.2));handle(P,n);handle(Q,k)'
const symbols=sdk.generateDiagram(symbolic,{format:'static-svg'}).svg
assert.throws(()=>sample('a=calc(floor(1)+__0);b=calc(1)'),/reserved/)
const renamed=symbolic.replaceAll(/\bn\b/g,'step').replaceAll(/\bk\b/g,'key').replace('tag(P,step','tag(P,n').replace('tag(Q,key','tag(Q,k')
assert.equal(symbols,sdk.generateDiagram(renamed,{format:'static-svg'}).svg)
for(const expression of ['x^3-x,-2,2','x*(x-.3),0,1','(x+.31)*(x-.4),-1,1','(x+.27)*(x-.32)*(x-.61),-1,1']){
 const call='root('+expression+')'
 const input='model();a='+call+';P=dot(a,0);show(P)'
 const result=sdk.diagnoseDrawing(input)
 assert.equal(result.code,'ROOT_AMBIGUOUS')
 assert.equal(input.slice(result.span.start,result.span.end),call)
}
assert.deepEqual(sample('a=root(x^3,-1,1);b=calc(1)'),[0,1,0])
assert.deepEqual(sample('a=root(x-2,0,2);b=calc(1)'),[2,1,0])
