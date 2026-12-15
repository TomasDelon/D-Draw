const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const sdk = require(path.resolve(process.argv[2] || 'sdk'));
const dir = path.join(__dirname, '../sdk/examples/verification/retired');
const source = id => fs.readFileSync(path.join(dir, `${id}.dd`), 'utf8');
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, `${a} != ${b}`);
for (const tilted of [false, true]) {
  const s = source('GC04').replace('B=(3,0)', tilted ? 'B=(3,3)' : 'B=(3,0)');
  for (let i = 0; i <= 80; i++) {
    const x = -3 + i / 10;
    const p = sdk.sampleDrawing(s.replace('slide(L,R,.5)', `slide(L,R,${i / 80})`), 0).observations.points;
    const t = Math.max(0, Math.min(1, tilted ? (x + 1) / 6 : x / 3));
    near(p.Q[0], 3 * t); near(p.Q[1], tilted ? 3 * t : 0);
  }
}
for (const edit of [false, true]) {
  let s = source('GC06');
  if (edit) s = s.replace('arc(H,2,30,150)', 'arc(H,1.5,30,210)').replace('swing(P,120)', 'swing(P,180)');
  for (let i = 0; i <= 40; i++) {
    const t = i / 40, a = (30 + (edit ? 180 : 120) * t) * Math.PI / 180;
    const p = sdk.sampleDrawing(s, t).observations.points.P;
    near(p[0], 3 + (edit ? 1.5 : 2) * Math.cos(a)); near(p[1], (edit ? 1.5 : 2) * Math.sin(a));
  }
  assert.match(sdk.createRevision(s, {format:'animated-svg'}).artifact, /fill="freeze"/);
}
for (const edit of [false, true]) {
  let s = source('GC10');
  if (edit) s = s.replace('A=(0,1)', 'A=(0,2)').replace('B=(1,2)', 'B=(1,1)');
  for (let i = 0; i <= 60; i++) {
    const t = i / 60, u = -2 + 6 * t, p = sdk.sampleDrawing(s, t).observations.points;
    near(p.Q[0], u); near(p.T[0], edit ? 2 : -1); near(p.T[1], edit ? 2-u : u+1);
    near(p.M[0], (p.Q[0]+p.T[0])/2); near(p.M[1], p.T[1]/2);
  }
  assert.match(sdk.createRevision(s, {format:'animated-svg'}).artifact, /fill="freeze"/);
}
console.log('GC04, GC06 and GC10 numerical samples passed; GC06 angle display and GC08/GC14 remain open.');
for(let i=0;i<=80;i++){
 const x=-1+i/10;
 const p=sdk.sampleDrawing(source('GC08').replace('slide(L,R,.4)','slide(L,R,'+i/80+')'),0).observations.points;
 const cuts=[p.Q,p.T].filter(Boolean);
 if(x<0||x>6)assert.equal(cuts.length,0);
 else{
  assert.ok(cuts.length);
  for(const [a,b] of cuts){near(a,x);near(b,Math.min(2*x,6-x))}
 }
}
