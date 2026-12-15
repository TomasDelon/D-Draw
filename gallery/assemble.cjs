'use strict'
const fs=require('node:fs')
const {gzipSync}=require('node:zlib')
const {glyphs,mount}=require('./math-labels.cjs')
const out=__dirname+'/../output/gallery/'
const template=fs.readFileSync(__dirname+'/atlas.html','utf8')
const palette=require('../sdk/profiles.cjs').defaultProfile().palette.dark
const pack=svg=>gzipSync(svg).toString('base64')
const segment=(key,group,format='interactive-svg')=>require('./'+key+'.cjs').map(({title,source,svg})=>({
  group,title,source,format,language:'JavaScript',svg:pack(svg)
}))
const definitions=segment('definitions','Definitions')
require('./definitions.cjs').definitions('us').forEach(({svg,source},i)=>{
 definitions[i].us=pack(svg)
 if(source!==definitions[i].source.replace('convention="fr"','convention="us"'))throw Error('Convention mismatch')
})
const rows=[...definitions,...segment('physics','Physical systems'),...segment('displacement','Physical systems'),...segment('release','Physical systems'),...segment('incline','Physical systems'),...segment('flight','Physical systems'),...segment('rolling','Physical systems'),...segment('crank','Physical systems'),...segment('fourbar','Physical systems'),...segment('square-map','Complex analysis'),...segment('algorithms','Algorithms','animated-svg'),...JSON.parse(fs.readFileSync(out+'compiled.json'))]
function addBatch(studies,groups){
 if(studies.length!==groups.length)throw Error('Missing study group')
 rows.push(...studies.map(({title,source,svg},i)=>({title,source,svg:pack(svg),group:groups[i],format:'interactive-svg',language:'JavaScript'})))
}
addBatch(require('./quartet.cjs'),['Optics','Euclidean geometry','Probability','Algorithms'])
addBatch(require('./quartet2.cjs'),['Linear algebra','Calculus','Chemistry','Automata'])
addBatch(require('./quartet4.cjs'),['Euclidean geometry','Waves','Spatial geometry','Curves'])
addBatch(require('./quartet5.cjs'),['Waves','Optics','Spatial geometry','Probability'])
rows.push(...require('./polarization/build.cjs').map(study=>({...study,group:'Chemistry',format:'interactive-html',language:'HTML'})))
function write(name,items,title='Scientific atlas'){
 const data=JSON.stringify({rows:items,palette,library:glyphs(items.filter(r=>r.svg))}).replaceAll('<','\\u003c')
 const license=fs.readFileSync(__dirname+'/../vendor/MathJax-LICENSE.txt','utf8')
 fs.writeFileSync(out+name,template.replaceAll('Scientific atlas',title).replace('/*DATA*/null',()=>data).replace('/*MOUNT*/',()=>mount.toString())+'\n<!-- MathJax\n'+license+'-->')
}
// Fixtures can enter the inventory automatically. Publication is an editorial choice.
function select(titles){
 return titles.map(title=>{
  const matches=rows.filter(row=>row.title===title||row.group+'/'+row.title===title)
  if(matches.length!==1)throw Error('Missing or ambiguous study '+title)
  return matches[0]
 })
}
write('Inventory.html',rows,'Test inventory')
const approved=select(Object.keys(require('./selection.json')))
write('Approved.html',approved,'Approved studies')
const drafts=require('./collection.cjs')().map(({svg,...rest})=>({...rest,svg:pack(svg),format:'interactive-svg',language:'JavaScript'}))
write('D-Draw.html',[...approved,...drafts],'Scientific atlas')
write('Emission.html',select(['Photon emission']),'Study draft')
fs.writeFileSync(out+'Spring.svg',require('./displacement.cjs')[0].svg)
fs.writeFileSync(out+'Release.svg',require('./release.cjs')[0].svg)
fs.writeFileSync(out+'Incline.svg',require('./incline.cjs')[0].svg)
fs.writeFileSync(out+'Flight.svg',require('./flight.cjs')[0].svg)
fs.writeFileSync(out+'Rolling.svg',require('./rolling.cjs')[0].svg)
fs.writeFileSync(out+'Crank.svg',require('./crank.cjs')[0].svg)
fs.writeFileSync(out+'FourBar.svg',require('./fourbar.cjs')[0].svg)
fs.writeFileSync(out+'SquareMap.svg',require('./square-map.cjs')[0].svg)
write('Preview.html',['Definitions','Physical systems','Automata'].flatMap(group=>rows.filter(r=>r.group===group).slice(0,2)))
console.log(rows.length,'drawings in',new Set(rows.map(r=>r.group)).size,'sections')

const review=['Deterministic finite automaton','Physical systems/Double pendulum','Physical systems/Vertical spring and mass','Physical systems/Harmonic oscillator','Physical systems/Coupled springs','Unit circle projections','Projection onto a closed segment','Stable merge','Fisher–Yates shuffle']
write('Review.html',select(review).map(row=>({...row,group:'Drafts'})),'Design review')
