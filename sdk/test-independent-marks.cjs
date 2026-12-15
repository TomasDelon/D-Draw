const sdk=require('./index.cjs'),assert=require('node:assert/strict')
const source='model();a=parameter(.5,0,1);b=parameter(1,0,2);A=dot(a,0);B=dot(b,1);F=plot(x^2,0,1);I=interval(A,B,.05);L=tag(B,f(y),.1,0);show(F,I,A,B,L);handle(A,a);handle(B,b)'
const {svg}=sdk.generateDiagram(source,{format:'interactive-svg'})
assert.match(svg,/href="#dd-mark-L"/)
assert.equal((svg.match(/data-control="[01]"/g)||[]).length,2)
assert.throws(()=>sdk.generateDiagram(source.replace('plot(x^2','plot(a*x')),/fixed plot/)
assert.throws(()=>sdk.generateDiagram(source.replace('.05)','-1)')),/positive/)
