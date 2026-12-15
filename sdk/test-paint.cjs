const assert=require('node:assert/strict');
const sdk=require('./index.cjs');
const source='style(glass,fill=linear(blue,gold),opacity=.32,width=2,join=round);style(warm,glass,fill=radial(gold,red),dash=4:2);paint(primary,glass);paint(secondary,warm,width=3,cap=square);A=(0,0);B=(3,0);C=drag(1,3);triangle(A,B,C);circle(A,1).secondary;move(C,2,2)';
for(const format of ['static-svg','interactive-svg','animated-svg']){
 const r=sdk.createRevision(source,{format});
 assert.match(r.artifact,/<linearGradient/);
 assert.match(r.artifact,/<radialGradient/);
 assert.match(r.artifact,/stroke-width:3/);
 assert.match(r.artifact,/fill-opacity:0.32/);
 assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,source);
}
assert.throws(()=>sdk.generateDiagram(source.replace('.32','2')),/opacity/);
assert.throws(()=>sdk.generateDiagram(source.replace('blue','url(bad)')),/color|fill/);
