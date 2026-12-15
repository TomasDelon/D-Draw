const assert=require('node:assert/strict');
const {boxPlaneSection,cylinderHorizontalSection}=require('./solid-sections.cjs');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
for(const [height,counts] of [[2,[3,6,3]],[3,[3,5,6,5,3]]]){
 const hs=height===2?[1,3,5]:[1,2.5,3.5,4.5,6];
 for(const [i,h] of hs.entries()){
  const p=boxPlaneSection([[0,0,0],[2,2,height]],[1,1,1,h]);assert.equal(p.length,counts[i]);
  for(const v of p){near(v.reduce((a,b)=>a+b),h);assert.ok(v.every((x,j)=>x>=0&&x<=[2,2,height][j]));}
 }
 assert.equal(boxPlaneSection([[0,0,0],[2,2,height]],[1,1,1,0]).length,1);
 assert.equal(boxPlaneSection([[0,0,0],[2,2,height]],[1,1,1,4+height]).length,1);
 assert.equal(boxPlaneSection([[0,0,0],[2,2,height]],[1,1,1,-.5]).length,0);
}
assert.equal(boxPlaneSection([[0,0,0],[2,2,2]],[1,0,0,0]).length,4);
assert.equal(boxPlaneSection([[0,0,0],[2,2,2]],[1,1,0,0]).length,2);
for(const r of [2,3]) for(const h of [-1,0,2,4,6]){
 const s=cylinderHorizontalSection(r,0,4,h);
 if(h<0||h>4)assert.equal(s,null);else {near(s.area,Math.PI*r*r);assert.deepEqual(s.center,[0,0,h]);}
}
assert.throws(()=>boxPlaneSection([[0,0,0],[1,1,1]],[0,0,0,1]),RangeError);
assert.throws(()=>cylinderHorizontalSection(0,0,4,1),RangeError);
console.log('finite solid sections passed');
const sdk=require('./index.cjs')
for(const src of ['sliceBox(2,2,2,1,1,1,3)','sliceCylinder(2,0,4,2)']){
 const at=t=>sdk.sampleDrawing(src,t).observations
 assert.equal(at(0).type,src.startsWith('sliceBox')?'polygon':'disk')
 assert.equal(at(.25).type,'empty')
 assert.equal(at(.75).type,'empty')
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const rev=sdk.createRevision(src,{format})
  sdk.rebuildRevision(rev.manifest)
  assert.equal(rev.artifact.includes('<script'),format==='interactive-svg')
 }
}
