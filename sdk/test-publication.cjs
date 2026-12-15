const assert=require('node:assert/strict');
const {sampleDrawing,createRevision,shareRevision,recoverRevision,publicationProfile}=require('./index.cjs');
const base='cut(sphere(5),3).linked.inverse';
const source=base+'.measure(cm,2).sweep(-3,2)';
const sample=(t,options)=>sampleDrawing(source,t,options);
assert.match(sample(0).svg,/h = 3\.00/);
assert.match(sample(0).svg,/r = 4\.00/);
assert.match(sample(.25).svg,/r ≈ 4\.77/);
assert.match(sample(.5001).svg,/h ≈ 0\.00/);
assert.match(sample(1).svg,/h = −3\.00/);
assert.match(sample(.5).svg,/font-style="normal">cm</);
assert.throws(()=>sampleDrawing(base+'.measure(px,8)',0),/measure/);
assert.throws(()=>sampleDrawing(base+'.measure(cm,-2)',0),/measure/);
const gray=publicationProfile('gray');
for(const input of [source,'derivative(x^3-3*x,-2,2).details()','oscillation(exp(-t/6),3*t,15)']){
 for(const mode of ['screen','dark','print','gray']){
  const profile=publicationProfile(mode);
  const a=sampleDrawing(input,.25),b=sampleDrawing(input,.25,{profile});
  assert.deepEqual(a.observations,b.observations);
  if(mode==='gray'){
   for(const [,r,g,blue] of b.svg.matchAll(/#([\da-f]{2})([\da-f]{2})([\da-f]{2})\b/gi))assert.ok(r===g&&g===blue,r+g+blue);
   if(input.startsWith('oscillation'))assert.match(b.svg,/stroke-dasharray/);
  }
  const rev=createRevision(input,{format:'interactive-svg',profile});
  const stored=recoverRevision(shareRevision(rev.manifest,rev.artifact));
  assert.deepEqual(stored.manifest,rev.manifest);
 }
}
assert.throws(()=>publicationProfile('unknown'),/publication/);
const styled=createRevision('polar(sin(4*t))',{format:'static-svg',profiles:{project:gray,illustration:{palette:{light:{primary:'#ff0000'}}}}});
assert.match(styled.artifact,/#ff0000/);
const old=require('./index.cjs').reviseRevision(styled.manifest,[{op:'replace',path:'/options/profiles/project',value:publicationProfile('print')}]);
assert.match(old.artifact,/#ff0000/);
assert.equal(require('./index.cjs').rebuildRevision(styled.manifest).artifact,styled.artifact);
console.log('PASS unit notation, four publication profiles, isolated overrides and recovery');
const planar=require('./examples/verification/visual-roles.json').circle
for(const mode of ['screen','print','gray','dark']){
 const profile=publicationProfile(mode,365)
 assert.equal(profile.geometry.strokeScale,1.6)
 const r=createRevision(planar,{format:'static-svg',profile})
 assert.match(r.artifact,/data-stroke-scale="1.6"/)
 assert.equal(recoverRevision(shareRevision(r.manifest,r.artifact)).artifact,r.artifact)
}
assert.throws(()=>publicationProfile('print',0),/placement width/)
const custom=planar.replace('model();','model();swatch(ink,red,2,.2,solid);')
assert.match(createRevision(custom,{format:'static-svg'}).artifact,/data-object="F"[^>]+stroke-width="2"/)
