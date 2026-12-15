const sdk=require('./index.cjs'),assert=require('node:assert/strict')
const source='model();a=parameter(.5,0,1);b=parameter(1,0,2);A=dot(a,0);B=dot(b,1);F=plot(x^2,0,1);I=interval(A,B,.05);L=tag(B,f(y),.1,0);show(F,I,A,B,L);handle(A,a);handle(B,b)'
const {svg}=sdk.generateDiagram(source,{format:'interactive-svg'})
assert.match(svg,/href="#dd-mark-L"/)
assert.equal((svg.match(/data-control="[01]"/g)||[]).length,2)
assert.throws(()=>sdk.generateDiagram(source.replace('plot(x^2','plot(a*x')),/fixed plot/)
assert.throws(()=>sdk.generateDiagram(source.replace('.05)','-1)')),/positive/)
for(const [name,n] of [['fr',4],['us',13]]){
 const input=source.replace('.05)', '.05,'+name+')')
 const obj=sdk.sampleDrawing(input,.25).observations.objects
 assert.equal(obj.I.lines[1].length,n)
 assert.deepEqual(obj.I.lines[0],[obj.A.points[0],obj.B.points[0]])
}
assert.throws(()=>sdk.generateDiagram(source.replace('.05)', '.05,other)')),/interval/)
for(const tag of ['A_n+1','v_i-2','d_1^2','x^2','ell_1','x-delta','f(x)+epsilon','f(t)g(x-t)']){
 const input=source.replace('f(y)',tag)
 const {svg}=sdk.generateDiagram(input,{format:'interactive-svg'})
 assert.match(svg,/id="dd-mark-L"/)
 assert.doesNotMatch(svg,/NaN|undefined\s*\)\s*scale/)
}
