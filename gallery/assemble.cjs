'use strict'
const fs=require('node:fs')
const {gzipSync}=require('node:zlib')
const out=__dirname+'/../output/gallery/'
const template=fs.readFileSync(__dirname+'/atlas.html','utf8')
const palette=require('../sdk/profiles.cjs').defaultProfile().palette.dark
const segment=(key,group)=>require('./'+key+'.cjs').map(({title,source,svg})=>({
  group,title,source,format:'interactive-svg',language:'JavaScript',svg:gzipSync(svg).toString('base64')
}))
const rows=[...segment('physics','Physical systems'),...segment('definitions','Definitions'),...JSON.parse(fs.readFileSync(out+'compiled.json'))]
function write(name,items){
 const data=JSON.stringify({rows:items,palette}).replaceAll('<','\\u003c')
 fs.writeFileSync(out+name,template.replace('/*DATA*/null',()=>data))
}
write('D-Draw.html',rows)
write('Preview.html',['Definitions','Physical systems','Automata'].flatMap(group=>rows.filter(r=>r.group===group).slice(0,2)))
console.log(rows.length,'drawings in',new Set(rows.map(r=>r.group)).size,'sections')
