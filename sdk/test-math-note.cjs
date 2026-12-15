'use strict';
const assert=require('node:assert/strict');
const {mathNote}=require('./math-note.cjs');
const render=s=>mathNote(s,100,50,'#123',16);
for(const s of ['A=[[2,0],[0,1/2]]','z_1 + S_5','x^2 + 1/3','α ≤ β × π','{a+b}/{c+d}','x_{12}^{n+1}']){
 const svg=render(s); assert.match(svg,/^<g transform="translate\(/); assert.match(svg,/font-family="serif"/); assert.ok(!svg.includes('undefined'));
}
assert.match(render('1/3'),/<path d="M 0 0 H /);
assert.match(render('[[1,2],[3,4]]'),/ Q /);
assert.match(render('<&"'),/&lt;.*&amp;.*&quot;/);
assert.throws(()=>render('{x'),SyntaxError);
assert.throws(()=>render('x_'),SyntaxError);
assert.throws(()=>render('[[1,2],[3]]'),SyntaxError);
assert.throws(()=>render('{'.repeat(14)+'x'+'}'.repeat(14)),RangeError);
assert.throws(()=>render('x'.repeat(513)),RangeError);
assert.throws(()=>render('x\u0000'),TypeError);
assert.match(render('𝑥'),/𝑥/);
assert.throws(()=>mathNote('x',0,0,'red" onload="x'),TypeError);
assert.throws(()=>mathNote('x',NaN,0,'red'),RangeError);
console.log('math-note tests passed');

const sdk=require('./index.cjs')
const tagged='math(.5,.1,"A=[[2,0],[0,1/2]]");math(.15,.15,"e_1");linearMap(2,0,0,.5+t,.5,-.4).details()'
for(const format of ['static-svg','interactive-svg','animated-svg']){
 const r=sdk.createRevision(tagged,{format})
 assert.equal((r.artifact.match(/data-math-note=/g)||[]).length,2)
 assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,tagged)
}
assert.throws(()=>sdk.generateDiagram(tagged.replace('.5,','1.5,')),/coordinate/)
