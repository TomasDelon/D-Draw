'use strict';
const assert = require('node:assert/strict');
const {generateDiagram} = require('./index.cjs');
const draw = source => generateDiagram(source,{format:'static-svg'});
for (const label of ['z','w']) {
  const source = `graph(); layout(tree); layer(R); layer(S,Z); layer(X,Y); node(R,"×"); node(S,"+"); node(Z,"${label}"); R--S; R--Z; S--X; S--Y; annotation(top,"f = (x+y)×${label}")`;
  const result = draw(source);
  assert.match(result.svg, /f = \(x\+y\)×/);
  assert.match(result.svg, /graph-node-R/);
}
for (const role of ['primary','secondary']) {
  const result = draw(`graph(); layout(circle); layer(A,B,C,D); node(A,"A",${role}); selected(A); A--B; B--C; C--D; D--A; annotation(bottom,"cycle",${role})`);
  assert.match(result.svg, /graph-annotation-0/);
  assert.match(result.svg, /graph-node-A/);
}
// Positioned math survives graph rendering alongside the selected accepting state.
const machine = draw('math(.5,.05,"L={w:|w|_1≡0}");graph();layer(E);layer(O);initial(E);final(E);selected(E);E->E("0");E->O("1");O->E("1");O->O("0")');
assert.match(machine.svg, /graph-node-E/);
assert.match(machine.svg, /accepting/);
assert.match(machine.svg, /translate\(/);
const probability = draw('math(.5,.05,"P(A∩B)=P(A)P(B|A)");graph();layer(R);layer(A,C);layer(B,D);node(B,"B  0.42",secondary);node(D,"Bᶜ  0.18");R--A("0.6",secondary);R--C("0.4");A--B("0.7",secondary);A--D("0.3")');
assert.match(probability.svg, /B  0\.42/);
assert.match(probability.svg, /Bᶜ  0\.18/);
assert.throws(() => draw('graph(); layout(tree); layer(A); layer(B,C); A--B'), /one parent/);
console.log('Graph layouts passed');
