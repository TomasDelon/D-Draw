'use strict'
// These pairs share a subject, not a visual identity. Keep both editable.
const families=[
 ['diagonal-slice','example-retired-GC17'],['saddle-rulings','saddle'],
 ['uniform','uniform-root'],
 ['world-lipschitz-cone','corner-cone'],
 ['studio-flight','flight-vectors'],
 ['lab-crank-slider','crank-velocity'],
 ['studio-physicslab-oscillator','phase-circle'],
 ['lab-coupled-energy','modal-exchange'],
 ['studio-cycle-maplab-square','squared-disk'],
 ['studio-lens','lens-rays'],
 ['arc-inscription','central-angle'],
 ['area-preserving-shear','shear-measure'],
 ['secant-limit','quadratic-secant'],
 ['lab-twin-ripples','fringes-screen'],
 ['triangle-altitude','studio-altitude'],['world-standing-wave','studio-wave-surface'],
 ['machine-03','epsilon-closure'],['world-cauchy','M02-B'],['scene-disk','discipline-41'],
 ['secant-limit','example-lessons150-secant-limit'],['discipline-12','lab-critical-angle'],
 ['studio-chord-slope','studio-symmetric'],['rolling-contact','discipline-5'],
 ['binary-suffix','ends-01'],['segment-projection','example-retired-GC04'],
 ['world-domination','world-norm-peak','world-moving-peak'],
 ['world-interior-closure','world-disk-boundary'],
 ['world-connected-disks','world-convex-chord'],
 ['world-square-lift','studio-cycle-maplab-log'],
 ['world-pitchfork','M17-B'],
 ['world-conditional-mean','world-conditional'],
 ['world-probability-limit','world-markov'],
 ['world-eigenbasis','M06-B','world-singular-values'],
 ['world-cable-catch','lab-travelling-pulley'],
 ['world-rough-impact','world-oblique','world-impulse'],
 ['world-strain-grid','world-bending-beam'],
 ['world-tape-table','world-binary-increment'],
 ['world-regex-steps','world-language','world-regex'],
 ['world-datapath','world-processor'],
 ['world-mutex-pair','world-race','world-deadlock'],
 ['world-queue-route','world-packet','world-weighted-routes']
]
module.exports=function related(rows){
 const byId=new Map(rows.map(r=>[r.id,r]))
 const titles=new Map()
 const alternatives=rows.filter(r=>r.variantOf).map(r=>[r.variantOf,r.id])
 for(const r of rows){
  const key=r.title.trim().toLowerCase()
  if(!titles.has(key))titles.set(key,[])
  titles.get(key).push(r.id)
 }
 for(const ids of [...families,...alternatives,...titles.values()]){
  const members=ids.filter(id=>byId.has(id))
  if(members.length<2)continue
  for(const id of members){
   const row=byId.get(id)
   row.related=[...new Set([...(row.related||[]),...members.filter(other=>other!==id)])]
  }
 }
}
