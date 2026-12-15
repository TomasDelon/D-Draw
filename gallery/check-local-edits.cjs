'use strict'
// Exercise changes on private revision copies. Never modify a published source.
const sdk=require('../sdk')
const assert=require('node:assert/strict')
const {read}=require('./language.cjs')
const one=(target,index,value)=>({op:'set-input',target,path:Array.isArray(index)?index:[index],value})
const together=(...changes)=>({op:'set-inputs',changes})
const word=value=>({op:'set-word',value})
const cases={
 'C02-B':one('pivot',0,2),
 'unit-circle-projections':one('P',2,45),
 'triangle-altitude':one('C',0,4),
 'varignon-s-parallelogram':one('C',0,2),
 'angle-in-a-semicircle':one('P',2,42),
 'bisecting-a-chord':one('B',2,50),
 'area-preserving-shear':one('P',0,.75),
 'incircle-contacts':together(one('B',0,8),one('C',1,6),one('I',0,2),one('I',1,2),one('circle',1,2)),
 'constant-area':one('C',2,.4),
 'pythagorean-squares':one('B',0,5),
 'from-a-chord-to-tangency':one('A',2,.5),
 'orthogonal-decomposition':one('project',0,2),
 'rank-one-map':one('P',2,35),
 'roots-of-unity':together(one('Z0',0,0),one('Z0',1,1)),
 'mo-bius-band':together(one('surface',5,-.5),one('surface',6,.5)),
 'trefoil-knot':one('R',[],2.3),
 'klein-bottle':one('surface',5,.4),
 'oblique-sphere-section':one('H',3,2),
 'cube-diagonal':together(one('cube',0,4),...['A','B'].flatMap((t,i)=>[-2,2,-2].map((v,j)=>one(t,j,i?-v:v)))),
 'spatial-projection':one('A',2,2),
 'tilted-cutting-plane':one('H',3,-.5),
 'two-circles-in-a-torus':one('cut',[0,1],.6),
 'horizontal-section-of-a-helicoid':one('cut',1,-.3),
 'pendulum-and-phase-portrait':one('pendulum',0,50),
 'damped-pendulum':one('pendulum',2,.7),
 'critical-angle':one('optics',2,45),
 'refraction-into-the-denser-medium':one('optics',2,28),
 'even-parity':word('10111'),
 'epsilon-closure':word('xyx'),
 'binary-suffix':word('0111'),
 'skeletal-and-explicit-views':{op:'rename',target:'N1',id:'N2'},
 'fused-rings':{op:'rename',target:'C10',id:'C11'},
 'stereochemistry':one('F',1,1.3),
 'tangent-to-a-parabola':one('tangent',[0,2],.75),
 'secant-limit':one('secant',2,1.5),
 'signed-area-between-crossing-curves':one('region',3,-1),
 'frenet-frame-on-a-helix':one('frenet',5,1.4),
 'which-way-is-steepest-on-a-saddle-':one('tangentPlane',7,90),
 'saddle':one('S',7,32),
 'catenoid':together(one('S',5,-1),one('S',6,1)),
 'circular-helix':one('Z',2,5),
 'viviani-s-curve':{op:'set-argument',target:'C',index:2,value:'-2*sin(t/2)'},
 'torus-and-fundamental-cycles':one('S',7,40),
 'great-circle-geodesic':{op:'set-argument',target:'G',index:4,value:'2*pi-.6'},
 'rolling-contact':one('H',4,240),
 'velocity-and-acceleration-in-circular-motion':one('show',[3,2],.85)
}
const failures=[],counts={}
let checked=0
for(const {id,folder,format='interactive-svg'} of require('./sources.json')){
 if(process.argv.includes('--references')&&!(id in cases))continue
 try{
  const s=read(id,folder)
  const {motion,sourceHash,family}=sdk.inspectDrawing(s,{details:true})
  const variable=motion.variables[0]
  const edit=cases[id]??one(variable.name,0,variable.initial===variable.bounds[0]?variable.bounds[1]:variable.bounds[0])
  const base=sdk.createRevision(s,{format,theme:'dark'})
  const result=sdk.reviseDrawing(base.manifest,{...edit,sourceHash},base.manifest.revisionId)
  assert.equal(result.manifest.parentRevisionId,base.manifest.revisionId)
  assert.notEqual(result.manifest.source.input,s)
  const updated=result.manifest.source.input
  const report=sdk.inspectDrawing(updated,{details:true})
  const changes=edit.op==='set-inputs'?edit.changes:edit.op==='set-input'?[edit]:[]
  for(const field of changes){
   const path=Array.isArray(field.path)?field.path:[field.path]
   const after=report.inputs.find(i=>i.target===field.target&&String(i.path)===String(path))
   assert.equal(after?.value,field.value)
  }
  if(edit.op==='set-word')assert.equal(report.motion.word,edit.value)
  if(edit.op==='rename')assert(report.objects.some(o=>o.id===edit.id))
  if(!(id in cases))assert.equal(report.motion.variables[0].initial,edit.value)
  if(id in cases){
   const o=sdk.sampleDrawing(updated,0).observations
   const near=(a,b)=>assert(Math.abs(a-b)<1e-8,a+' vs '+b)
   if(id==='orthogonal-decomposition')assert.deepEqual(o.projection,[2,0])
   if(id==='tangent-to-a-parabola')near(o.slopes.P,-2.4)
   if(id==='two-circles-in-a-torus')near(o.radii[1]-o.radii[0],2*Math.sqrt(.6**2-.38**2))
   if(id==='horizontal-section-of-a-helicoid')near(o.angle,-.3*2*Math.PI/1.6)
   if(id==='cube-diagonal')near(Math.hypot(...o.points.A.map((v,i)=>v-o.points.B[i])),4*Math.sqrt(3))
   if(id==='critical-angle')assert.equal(o.thetaTransmitted,null)
   if(id==='C02-B')assert.equal(report.motion.variables[1].initial,2)
   if(family==='graph')assert.equal(o.walk.accepted,id!=='epsilon-closure')
  }
  const portable=sdk.shareRevision(result.manifest,result.artifact)
  const recovered=sdk.recoverRevision(portable)
  assert.equal(recovered.manifest.source.input,result.manifest.source.input)
  assert.equal(recovered.artifact,result.artifact)
  assert.equal(sdk.undoDrawing(recovered.manifest,base.manifest).artifact,base.artifact)
  counts[family]=(counts[family]||0)+1
  if(result.artifact===base.artifact)console.log("Identical SVG",id)
  checked++
 }catch(e){failures.push([id,e.message.slice(0,145)]);console.error(failures.at(-1))}
}
console.log(checked,'edits, portable recoveries and undos',counts)
assert.deepEqual(failures,[])
assert.equal(checked,process.argv.includes('--references')?Object.keys(cases).length:require('./sources.json').length)
