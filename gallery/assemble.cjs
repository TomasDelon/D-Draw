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
const rows=[...definitions,...segment('physics','Physical systems'),...segment('algorithms','Algorithms','animated-svg'),...JSON.parse(fs.readFileSync(out+'compiled.json'))]
function write(name,items,review=false){
 const data=JSON.stringify({rows:items,palette,library:glyphs(items)}).replaceAll('<','\\u003c')
 const license=fs.readFileSync(__dirname+'/../vendor/MathJax-LICENSE.txt','utf8')
 fs.writeFileSync(out+name,template.replaceAll('Scientific atlas',review?'Design review':'Scientific atlas').replace('/*DATA*/null',()=>data).replace('/*MOUNT*/',()=>mount.toString())+'\n<!-- MathJax\n'+license+'-->')
}
write('D-Draw.html',rows)
write('Preview.html',['Definitions','Physical systems','Automata'].flatMap(group=>rows.filter(r=>r.group===group).slice(0,2)))
console.log(rows.length,'drawings in',new Set(rows.map(r=>r.group)).size,'sections')

const review=['Deterministic finite automaton','Double pendulum','Vertical spring and mass','Harmonic oscillator','Coupled springs','Unit circle projections','Projection onto a closed segment','Stable merge','Fisher–Yates shuffle']
write('Review.html',review.map(title=>{
 const row=rows.find(r=>r.title===title)
 if(!row)throw Error('Missing review example '+title)
 return {...row,group:'Drafts'}
}),true)
