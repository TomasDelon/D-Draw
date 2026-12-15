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
const raw='A=(0,0);B=(3,0);C=drag(1,3);triangle(A,B,C).fill;move(C,2,2)';
const soft=raw.replace('.fill','.fill.rounded');
for(const t of [0,.25,.5,1]){
 const frame=sdk.sampleDrawing(soft,t);
 assert.deepEqual(frame.observations,sdk.sampleDrawing(raw,t).observations);
 assert.equal(frame.svg.match(/<polygon points="([^"]+)"/)[1].split(' ').length,21);
}
for(const format of ['static-svg','interactive-svg','animated-svg']){
 const r=sdk.createRevision(soft,{format});
 sdk.rebuildRevision(r.manifest);
 assert.ok(!r.artifact.includes('NaN'));
}
assert.throws(()=>sdk.expandDrawing('A=(0,0);B=(1,0);segment(A,B).rounded'),/polygon/i)
const scale=(n,lo=0,hi=100)=>'paint(primary,fill=scale('+n+','+lo+','+hi+',#000000,#ffffff),opacity=.6);'+raw
for(const [n,c] of [[0,'000000'],[50,'808080'],[100,'ffffff']]){
 const svg=sdk.createRevision(scale(n),{format:'interactive-svg'}).artifact
 assert.ok(svg.includes('fill:#'+c))
 assert.ok(!svg.includes('Gradient'))
}
for(const s of [scale(101),scale(0,0,0),scale(-1)])assert.throws(()=>sdk.expandDrawing(s),/scale/)
