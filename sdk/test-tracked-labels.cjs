const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const orbit='model();P=dot(1,0,1);Q=dot(-1,0,-1);L=segment(P,Q);show(P,Q,L);label(P,P);label(Q,Q);label(L,a);orbitCamera(0,360,25)'
const crossing='model();t=parameter(.5,-1,1);P=dot(t,0);Q=dot(-t,0);A=dot(-2,-1);B=dot(2,1);L=segment(A,B);show(P,Q,L);label(P,P);label(Q,Q);handle(P)'
const overflow='model();A=dot(0,0);B=dot(2,0);L=segment(A,B);show(L,A,B);panel(A,B);label(B,WWWWWWWWWWWWWWWWWWWWWWWW);layout()'
const repeat='model();A=dot(-1,0);B=dot(1,0);L=segment(A,B);show(L,A,B);panel(B,A);label(B,B);layout()'
const curve='model();F=curve(cos(t),sin(t),0,2*pi);show(F);label(F,f);layout()'
const arrow='model();A=dot(-1,0);B=dot(1,0);V=vector(A,B);show(A,V,B);label(A,A);label(B,B);label(V,v)'
module.exports={orbit,crossing,overflow,repeat,curve,arrow}
if(require.main===module){
 const render=s=>sdk.createRevision(s,{format:'static-svg'}).artifact
 const svg=render(overflow)
 assert.match(svg,/<text [^>]*opacity="0"/)
 assert.ok(sdk.auditModel(svg).some(w=>w.code==='deferred-label'&&w.ids.includes('B')))
 const panels=[...render(repeat).matchAll(/<text [^>]* x="([\d.]+)"[^>]*font-size="([\d.]+)"/g)]
 assert.equal(panels.length,2)
 const w=+render(repeat).match(/viewBox="0 0 (\d+)/)[1]/2
 assert.ok(+panels[0][1]<w-12&&+panels[1][1]>w+12)
 assert.ok(+panels[0][2]*365/(2*w)>=11)
 for(const s of [orbit,crossing,overflow,repeat,curve,arrow]){
  for(const format of ['static-svg','interactive-svg',...([orbit,crossing].includes(s)?['animated-svg']:[])]){
   const r=sdk.createRevision(s,{format})
   assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).artifact,r.artifact)
  }
 }
 console.log('Deferred labels, panel isolation, font sizing and 14 portable revisions passed')
}
