const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const base='model();A=dot(-1,0);B=dot(1,1);'
const compact=base+'show(segment(A,B).auxiliary,A,B)'
const expanded=base+'Inline1=segment(A,B);show(Inline1.auxiliary,A,B)'
for(const format of ['static-svg','interactive-svg']){
 const render=src=>sdk.generateDiagram(src,{theme:'dark',format}).svg
 assert.equal(render(compact),render(expanded))
 assert.throws(()=>render(compact.replace('auxiliary','unknown')),/Unknown style/)
 assert.match(render('f(x)=x^2;show(f,derivative(f).focus)'),/data-object/)
}
