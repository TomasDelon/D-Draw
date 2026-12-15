const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const sdk = require('../sdk');
const dir = path.join(__dirname, '../sdk/examples/verification/lessons150');
const source = name => fs.readFileSync(path.join(dir, name + '.dd'), 'utf8').trim();
const near = (a, b, tol = 1e-8) => assert.ok(Number.isFinite(a) && Math.abs(a-b) < tol, `${a} != ${b}`);
const area = (a,b,c) => Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/2;
const dist = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
const eqPoint = (a,b) => { near(a[0],b[0]); near(a[1],b[1]); };
const triangle = source('triangle-area');
for (const phase of [0,.1,.25,.5,.75,1]) {
  const {A,B,C,P,Q,R} = sdk.sampleDrawing(triangle,phase).observations.points;
  near(area(A,B,C),4); near(area(P,Q,R),4);
  near(dist(P,Q),dist(A,B)); near(dist(Q,R),dist(B,C)); near(dist(R,P),dist(C,A));
  if (phase === 1) {
    eqPoint(Q,C); eqPoint(R,B);
    eqPoint(P,[B[0]+C[0]-A[0], B[1]+C[1]-A[1]]);
    near(2*area(A,B,C),8);
  }
}
const secant = source('secant-limit');
for (const phase of [0,.125,.25,.499,.5,.501,.75,1]) {
  const frame = sdk.sampleDrawing(secant,phase), {P,Q} = frame.observations.points;
  near(P[0],1); near(P[1],1); near(Q[1],Q[0]**2);
  near(frame.observations.secantSlopes['1'],Q[0]+1,1e-6);
  if (phase === .5) { eqPoint(P,Q); near(frame.observations.secantSlopes['1'],2); }
  assert.doesNotMatch(frame.svg.split('<script')[0],/\b(?:NaN|Infinity)\b/);
}
for (const input of [triangle,secant]) {
  const revision = sdk.createRevision(input,{format:'interactive-svg'});
  const recovered = sdk.recoverRevision(sdk.shareRevision(revision.manifest,revision.artifact));
  assert.equal(recovered.manifest.source.input,input);
}
console.log('PASS triangle area, secant coincidence and editable revision recovery');
