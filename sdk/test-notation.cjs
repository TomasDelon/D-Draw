const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const {mathNote}=require('./math-note.cjs')
const formula=String.raw`x^2={a}/{b} + 3\unit{m s^{-2}} + \chem{H_2O} + \chem{Ca^{2+}}`
const source='math(.5,.12,'+JSON.stringify(formula)+');A=(0,0);B=on(A,1,0);segment(A,B);spin(B)'
if(require.main===module){
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const r=sdk.createRevision(source,{format})
  const svg=r.artifact
  assert.match(svg,/font-style="italic">x<\/text>/)
  assert.match(svg,/font-style="normal">m <\/text>/)
  assert.match(svg,/font-style="normal">H<\/text>/)
  assert.match(svg,/font-style="normal">Ca<\/text>/)
  assert.doesNotMatch(svg,/\\(chem|unit)/)
  assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,svg)).manifest.source.input,source)
 }
 const note=t=>mathNote(t,1,1,'#123')
 assert.match(note('sin x'),/>sin <\/tspan>.*italic">x</)
 assert.match(note('\\unit{N}'),/normal">N</)
 assert.match(note('\\chem{A<&}'),/A&lt;&amp;/)
 assert.throws(()=>note('\\chem{O'),SyntaxError)
 console.log('Math, units and chemical notation passed all SVG modes')
}
module.exports={source,formula}
