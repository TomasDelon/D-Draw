const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'./index.cjs')
const sample=s=>sdk.sampleDrawing(s,0).observations
const ring='molecule();ring(C1,C2,C3,C4,C5,C6);skeletal();'
const bridge=ring+'bridge(C1,C4,C7)'
const fused=ring+'fuse(C1,C2,C7,C8,C9,C10)'
for(const [s,n,e] of [[bridge,7,8],[bridge.replace('C7)','C7,C8)'),8,9],[fused,10,11]]){
 const {sites,bonds}=sample(s)
 assert.equal(new Set(sites.map(p=>p.id)).size,n)
 assert.equal(new Set(bonds.map(p=>p.id)).size,e)
 const ray=(p,id)=>{const q=sites.find(x=>x.id===id);return Math.atan2(q.y-p.y,q.x-p.x)}
 for(const p of sites){
  const angles=bonds.filter(b=>[b.a,b.b].includes(p.id)).map(b=>ray(p,b.a===p.id?b.b:b.a))
  for(let i=1;i<angles.length;i++)for(let j=0;j<i;j++)assert.ok(Math.cos(angles[i]-angles[j])<Math.cos(Math.PI/6),p.id)
 }
}
assert.throws(()=>sample(ring+'bridge(C1,C2,O)'),/nonadjacent/)
module.exports={bridge,fused}
const stereo='molecule();C(0,0);F(1,1);Cl(-1,-1);Br(1,-1);H(-1,1);bond(C,F);bond(C,Cl);bond(C,Br);bond(C,H);wedge(C,F);dash(C,Br)'
for(const mode of ['',';reflect(preserve)',';reflect(mirror)']){
 const s=stereo+mode,{sites,bonds}=sample(s)
 const site=id=>sites.find(p=>p.id===id)
 const z=id=>bonds.find(b=>b.b===id).stereo==='wedge'?1:-1
 const volume=(site('F').x*site('Br').y-site('Br').x*site('F').y)*z('F')
 assert.equal(volume,mode.endsWith('(mirror)')?2:-2)
 assert.equal(z('F'),-z('Br'))
 const svg=sdk.generateDiagram(s,{format:'static-svg'}).svg
 assert.match(svg,/data-stereo="wedge"/)
 assert.match(svg,/data-stereo="dash"/)
}
assert.throws(()=>sample(stereo+';wedge(F,C)'),/one stereo/)
assert.throws(()=>sample(stereo.replace('bond(C,F)','bond(C,F,2)')),/single bond/)
module.exports.stereo=stereo
const form='molecule();O1(-1,0);O2(0,.5);O3(1,0);bond(O1,O2,2);bond(O2,O3);charge(O2,1);charge(O3,-1);pairs(O1,2);pairs(O2,1);pairs(O3,3)'
const alternate=form.replace('O1(-1,0)','O1(1,0)').replace('O3(1,0)','O3(-1,0)').replaceAll('O1','O4').replaceAll('O3','O1').replaceAll('O4','O3')
const report=sdk.compareMolecules(form,alternate,'resonance')
assert.equal(report.totalCharge,0)
assert.equal(report.electrons,18)
assert.equal(report.changes.length,2)
assert.equal((sdk.generateDiagram(form,{format:'static-svg'}).svg.match(/data-pair=/g)||[]).length,12)
assert.throws(()=>sdk.compareMolecules(form,alternate.replace('pairs(O2,1)','pairs(O2,2)'),'resonance'),/electron/)
const left='molecule();H1(-2,0);H2(-1,0);Cl1(1,0);Cl2(2,0);bond(H1,H2);bond(Cl1,Cl2)'
const right=left.replace('H1,H2','H1,Cl1').replace('Cl1,Cl2','H2,Cl2')
assert.equal(sdk.compareMolecules(left,right).changes.length,4)
assert.throws(()=>sdk.compareMolecules(left,right,'resonance'),/connectivity/)
assert.throws(()=>sdk.compareMolecules(left,right+';charge(H1,1)'),/charge/)
assert.throws(()=>sdk.compareMolecules(left,right+';isotope(H2,2)'),/identity/)
assert.throws(()=>sdk.compareMolecules(left,right.replaceAll('H1','H5')),/identity/)
Object.assign(module.exports,{form,alternate})
const spatial='molecule();O(0,0);H1(-.8,-.6);H2(.8,-.6);bond(O,H1);bond(O,H2);hydrogens(O,0);pairs(O,2);depth(O,.3);views()'
for(const format of ['static-svg','interactive-svg','animated-svg']){
 const r=sdk.createRevision(spatial,{format})
 assert.match(r.artifact,/data-view="spatial"/)
 assert.match(r.artifact,/data-view="lewis"/)
 assert.equal((r.artifact.match(/data-key="atom:O"/g)||[]).length,3)
 assert.equal((r.artifact.match(/data-pair=/g)||[]).length,4)
 assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).artifact,r.artifact)
}
module.exports.spatial=spatial
