const assert=require('node:assert/strict')
const {parse,renderer}=require('./schematic.cjs')
const molecule=body=>parse('molecule()\n'+body).spec
assert.throws(()=>molecule('Xx1(0,0)\nC1(1,0)\nbond(Xx1,C1)'),/element/i)
const generic=molecule('X1(0,0)\nC1(1,0)\ngeneric(X1)\nbond(X1,C1)')
assert.equal(generic.sites[0].placeholder,true)
assert.throws(()=>molecule('X1(0,0)\nC1(1,0)\nbond(X1,C1)'),/element/i)
const charged=molecule('N1(0,0)\nH1(1,0)\ncharge(N1,1)\nbond(N1,H1)')
assert.equal(charged.totalCharge,1)
assert.equal(charged.sites[0].charge,1)
assert.throws(()=>molecule('C1(0,0)\nH1(1,0)\ncharge(C1,1.5)\nbond(C1,H1)'),/charge/i)
const over=molecule('O1(0,0)\nC1(1,0)\nC2(-1,0)\nC3(0,1)\nbond(O1,C1)\nbond(O1,C2)\nbond(O1,C3)')
assert.ok(over.diagnostics.some(d=>d.site==='O1' && /valence/i.test(d.message)))
const ring=molecule('ring(C1,C2,C3,C4,C5,C6)\nskeletal()\nO1(2,0)\nbond(C1,O1)')
assert.equal(ring.bonds.length,7)
console.log('molecule tests passed')
const sdk=require('./index.cjs')
const spread='molecule();C1(0,0);C2(1,0);C3(40,0);bond(C1,C2);bond(C2,C3)'
for(const format of ['static-svg','interactive-svg','animated-svg']){
 const r=sdk.createRevision(spread,{format})
 assert.ok(+r.artifact.match(/viewBox="0 0 (\d+)/)[1]>600)
 assert.equal(sdk.rebuildRevision(r.manifest).artifact,r.artifact)
}
assert.throws(()=>sdk.sampleDrawing(spread.replace('40,0','40000,0'),0),/C1.*C2.*inset/)
