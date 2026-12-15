// Run from any directory: node checks/domain-coverage.cjs [path-to-sdk]
const assert = require('node:assert/strict');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const sdkPath = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(__dirname, '../sdk');
const sdk = require(path.join(sdkPath, 'index.cjs'));
const near = (a, b) => assert.ok(Number.isFinite(a) && Math.abs(a-b) < 1e-8, `${a} != ${b}`);
function object(source, id) { return sdk.expandDrawing(source).spec.objects[id]; }
function choose(n,k) { let r=1; for(let i=1;i<=k;i++) r=r*(n-i+1)/i; return r; }
for (const [n,p] of [[8,.5],[4,.25]]) {
  const source = `model();P=walkdist(${n},${p});show(P)`;
  const lines = object(source,'P').lines;
  assert.equal(lines.length,n+1);
  let mass=0, mean=0;
  lines.forEach((line,k) => {
    const [x,y]=line[1]; near(x,2*k-n);
    near(y,choose(n,k)*p**k*(1-p)**(n-k)); mass+=y; mean+=x*y;
  });
  near(mass,1); near(mean,n*(2*p-1));
}
let previousError=Infinity;
for (const n of [4,8,16]) {
  const source=`model();E=euler(y,0,1,1,${n});show(E)`;
  const points=object(source,'E').lines[0];
  assert.equal(points.length,n+1);
  points.forEach(([x,y],i)=>{ near(x,i/n); near(y,(1+1/n)**i); });
  const error=Math.abs(Math.E-points.at(-1)[1]);
  assert.ok(error<previousError); previousError=error;
}
// The public revision/sampling checks exercise original and edited source, with
// independent equations and source recovery for each of the science studies.
const result=spawnSync(process.execPath,[path.join(__dirname,'science-cycle.cjs'),sdkPath],{stdio:'inherit'});
if (result.error) throw result.error;
assert.equal(result.status,0,'science-cycle failed');
console.log('PASS domain coverage: binomial mass and mean; Euler convergence; science revisions');
