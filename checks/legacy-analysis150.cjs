const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const load = Module._load;
Module._load = function(request, ...args) {
  if (/^(studies|originals|original-scenes)\.cjs$/.test(path.basename(request))) throw Error('Historical lookup: ' + request);
  return load.call(this, request, ...args);
};
const sdk = require('../sdk');
const near = (a,b,t=1e-6) => assert.ok(Number.isFinite(a) && Math.abs(a-b)<t, `${a} != ${b}`);
const vector = (a,b,t) => { assert.equal(a.length,b.length); a.forEach((v,i)=>near(v,b[i],t)); };
const cases = {
  'complex-plane': (o,i) => { const [x,y]=[[2,1.5],[1,2]][i]; vector(o.points.Z,[x,y]); vector(o.points.A,[x,0]); vector(o.points.B,[0,y]); near(Math.hypot(...o.points.Z),Math.hypot(x,y)); },
  'roots-unity': (o,i) => { const n=[6,9][i], p=o.geometry.objects[0]; assert.equal(p.closed,true); assert.equal(p.points.length,n); p.points.forEach((v,k)=>vector(v,[Math.cos(2*Math.PI*k/n),Math.sin(2*Math.PI*k/n),0])); },
  newton: (o,i,phase) => { const x=o.x; if (phase === 0) near(x,[2,1.5][i]); near(o.y,x*x-2); near(o.slope,2*x,2e-6); near(o.x-o.y/o.slope,(x+2/x)/2,1e-6); },
  'slope-field': (o,i,phase) => { const c=[.25,1][i], x=2*phase; near(o.x,x,1e-6); near(o.y,x-1+c*Math.exp(-x),2e-6); near(o.vx,1); near(o.vy,o.x-o.y); },
  'phase-portrait': (o,i,phase) => { const r=[.9,1.6][i], t=2*Math.PI*phase; vector([o.x,o.y],[r*Math.cos(t),-r*Math.sin(t)],2e-6); near(o.vx,o.y); near(o.vy,-o.x); near(o.x**2+o.y**2,r*r,2e-6); },
  taylor: (o,i) => vector(o.coefficients,[0,1,0,-1/6,0,1/120].slice(0,[4,6][i]),1e-6),
  fourier: (o,i,phase) => { const n=[3,5][i]; near(o.value,4/Math.PI*Array.from({length:n},(_,k)=>Math.sin(2*Math.PI*(2*k+1)*phase)/(2*k+1)).reduce((a,b)=>a+b,0)); near(o.endpoint[1],o.value); }
};
for (const [id,verify] of Object.entries(cases)) {
  const sources = [1,2].map(n=>fs.readFileSync(path.join(__dirname,`../sdk/examples/verification/analysis150/${id}-${n}.dd`),'utf8').trim());
  assert.notEqual(sources[0],sources[1]);
  sources.forEach((input,i)=> {
    for (const phase of (['newton','taylor'].includes(id) ? [0] : [0,.117,.277])) {
      const frame=sdk.sampleDrawing(input,phase);
      assert.match(frame.svg,/<svg\b/); assert.doesNotMatch(frame.svg.split('<script')[0],/\b(?:NaN|Infinity)\b/);
      verify(frame.observations,i,phase);
    }
    const revision=sdk.createRevision(input,{format:id === 'complex-plane' ? 'static-svg' : 'interactive-svg'});
    const recovered=sdk.recoverRevision(sdk.shareRevision(revision.manifest,revision.artifact));
    assert.equal(recovered.manifest.source.input,input);
  });
}
console.log('PASS 7 direct analysis replacements, two choices each, numerical observations and revision recovery');
