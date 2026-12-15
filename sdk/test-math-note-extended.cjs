'use strict';
const assert=require('node:assert/strict');
const sdk=require('./index.cjs');
const {mathNote}=require('./math-note.cjs');
const render=text=>mathNote(text,100,50,'#123',16);
const expressions=[String.raw`\sum{i=1}{n}{i^2}`,String.raw`\int{0}{1}{x dx}`,String.raw`\lim{x→0}{{sin x}/x}`,String.raw`\vec{v}`,String.raw`\cases{[[x,x>0],[-x,x≤0]]}`,String.raw`\det{[[a,b],[c,d]]}`,'[[1,2,3],[4,5,6]]','[[1,2,3,4,5],[6,7,8,9,10],[11,12,13,14,15],[16,17,18,19,20],[21,22,23,24,25]]'];
for(const expression of expressions){
 const svg=render(expression);
 assert.ok(!svg.includes('undefined'));
 const source=`math(.5,.5,${JSON.stringify(expression)});linearMap(2,0,0,.5+t,.5,-.4).details()`;
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const revision=sdk.createRevision(source,{format});
  assert.match(revision.artifact,/data-math-note=/);
  assert.equal(sdk.recoverRevision(sdk.shareRevision(revision.manifest,revision.artifact)).manifest.source.input,source);
 }
}
assert.match(render(expressions[0]),/∑/);
assert.match(render(expressions[1]),/∫/);
assert.match(render(expressions[2]),/lim/);
assert.match(render(expressions[3]),/<path/);
assert.match(render(expressions[4]),/&gt;/);
assert.match(render(expressions[5]),/ V /);
for(const bad of ['[[1,2],[3]]','[[1,2,3,4,5,6]]','[[1],[2],[3],[4],[5],[6]]',String.raw`\det{[[1,2,3],[4,5,6]]}`,String.raw`\sum{1}{2}`]) assert.throws(()=>render(bad));
assert.throws(()=>render(String.raw`\vec{`+'{'.repeat(13)+'x'+'}'.repeat(14)),RangeError);
assert.throws(()=>render('x\u0000'),TypeError);
console.log('extended math-note tests passed');
