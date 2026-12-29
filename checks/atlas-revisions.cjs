'use strict'
// Review the three redesigned drawings separately without changing Latest.
const {inventory,build}=require('../gallery/full.cjs')
const {diff}=require('../gallery/iteration.cjs')
const assert=require('node:assert/strict')
const rows=inventory()
const added=['studio-physicslab-saddle-flow','discipline-51','example-topology150-trefoil']
const run=require('../sdk').compileProgram(rows.find(r=>r.id===added[0]).source)
for(const dx of [-180,-1,0,103,179])for(const dy of [-153,0,86,159]){
 const {field:[x,y],product}=run(1,{dx,dy})
 assert(Math.abs(x-.59*(Math.abs(dx)<3?0:dx))<1e-8)
 assert(Math.abs(y+.59*dy)<1e-8)
 assert(Math.abs(x*y+.59**2*product)<1e-7)
}
if(process.argv.includes('--build'))build('latest',undefined,{...diff([],rows,'review-01'),added})
