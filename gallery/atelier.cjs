'use strict'
// The atlas is a client of the compiler. This file only discovers .dd
// sources and orders the editorial selection. No drawing lives in the host.
const fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'../sdk/examples/atelier')
const groups={
 mechanics:'Machines and motion',automata:'Reading an input',waves:'Waves and optics',
 dynamics:'Dynamical systems',fields:'Fields and forces',computing:'Algorithms in motion',
 memory:'Execution and memory',mathematics:'Geometry and change',statistics:'Variation and fit',electricity:'Electrostatics'
}
function additions(){
 const entries=[]
 for(const [section,group] of Object.entries(groups)){
  const dir=path.join(root,section)
  if(!fs.existsSync(path.join(dir,'catalog.json')))continue
  const files=new Set(fs.readdirSync(dir).filter(name=>name.endsWith('.dd')))
  const catalog=JSON.parse(fs.readFileSync(path.join(dir,'catalog.json'),'utf8'))
  for(const {id,title,sourceFile,question} of catalog){
   if(!/^[a-z][a-z0-9-]*$/.test(id)||!files.delete(sourceFile)||!title||!question)throw Error('Invalid entry in '+section+': '+id)
   const source=fs.readFileSync(path.join(dir,sourceFile),'utf8').trim()
   const variant=require('../sdk/example-variant.cjs').recipe('lab-'+id,source)
   entries.push({id:'lab-'+id,group,title,question,variant,file:'atelier/'+section+'/'+sourceFile,source,language:true,atelier:true})
  }
  if(files.size)throw Error('Unlisted '+section+' files: '+[...files])
 }
 return entries
}
function curate(rows){
 const spanish=require('./atelier-es.json')
 for(const r of rows)if(Object.hasOwn(spanish,r.id))r.es=spanish[r.id]
 const byId=new Map(rows.map(r=>[r.id,r]))
 if(byId.size!==rows.length)throw Error('Duplicate gallery id')
 let rank=0
 function feature(group,ids){
  for(const id of ids){
   const r=byId.get(id)
   if(!r||r.selection)throw Error('Unknown or repeated selection '+id)
   r.selection={group,rank:rank++}
  }
 }
 // Alternate a solid mechanism, a field and a construction at the entrance.
 feature('In focus',['lab-rack-and-pinion','lab-critical-angle','lab-kepler-areas','lab-binary-remainders','lab-coupled-energy','lab-four-slits'])
 feature("Visual studies",rows.filter(r=>r.id.startsWith("visual-")).map(r=>r.id))
 for(const [group] of Object.values(require('./worlds.cjs').catalog)){
  feature(group,rows.filter(r=>r.group===group&&r.id.startsWith('world-')).map(r=>r.id))
 }
 for(const group of Object.values(groups)){
  const ids=rows.filter(r=>r.group===group&&r.atelier&&!r.selection).map(r=>r.id)
  feature(group,ids)
 }
 feature('Light and water',['scene-fire','scene-salts','scene-caustic','scene-drop','scene-tank','scene-press','scene-flow','scene-jet','scene-standing'])
 feature('Geometry and motion',['scene-disk','scene-membrane','scene-lorenz','spring','incline','rolling'])
 feature('Automata as sets',['machine-09','machine-10','machine-11','machine-12','machine-15','machine-14'])
 feature('Sections and surfaces',['saddle','great-circle-geodesic','oblique-sphere-section','torus-and-fundamental-cycles','catenoid','horizontal-section-of-a-helicoid'])
 feature('Change and accumulation',['secant-limit','product','convolution'])
 return rows
}
module.exports={additions,curate}
