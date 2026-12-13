const assert=require('node:assert/strict');
const {createRevision,shareRevision,recoverRevision,reviseRevision,sampleDrawing}=require('./index.cjs');
const source='panels()\ntangent(sin,0)\n---\ntangent(sin,1)';
const options={format:'static-svg'};
const a=createRevision(source,options);
assert.equal(new Set([...a.artifact.matchAll(/ id="([^"]+)"/g)].map(m=>m[1])).size,2);
assert.deepEqual(recoverRevision(shareRevision(a.manifest,a.artifact)),a);
const b=reviseRevision(a.manifest,[{op:'replace',path:'/input',value:source.replace('sin,1','sin,2')}]);
assert.equal(a.artifact.split('</svg>')[0],b.artifact.split('</svg>')[0]);
assert.notEqual(a.artifact,b.artifact);
assert.equal(sampleDrawing(source,0).observations.panels[0].slopes.P,1);
for(const invalid of ['panels()\n'+source,'panels()\nA=(0,0)',source+'\n---\n',source+'\n---\n'+source])assert.throws(()=>createRevision(invalid,options));
assert.throws(()=>createRevision(source,{format:'interactive-svg'}));
console.log('PASS isolated panel revisions, observations and bounded composition');
const override={typography:{scale:1.15,text:'mono'},geometry:{strokeScale:1.5}};
const {generateDiagram}=require('./generation.cjs');
for(const key of ['cycle-graph-parity','cycle-data-kiln']){
 const source=require('./studies.cjs').readStudy(key);
 const styled=generateDiagram(source,{...options,profile:override});
 assert.match(styled.svg,/monospace/);
 for(const k of ['typography.scale','typography.text','geometry.strokeScale'])assert.ok(styled.profileCoverage.applied.includes(k),k);
 assert.equal(styled.svg,sampleDrawing(source,0,{profile:override}).svg);
}
