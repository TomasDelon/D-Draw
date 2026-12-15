'use strict'
const fs=require('node:fs')
const {glyphs,mount}=require('./math-labels.cjs')
const {compile,collection,read}=require('./language.cjs')
const entries=require('./sources.json')
const batches={
 ...Object.fromEntries(['relations','mechanics','constructions'].map(folder=>[folder,entries.filter(row=>row.folder===folder)])),
 optics:entries.filter(row=>row.group==='Ondas y óptica'&&!row.folder)
}
for(const code of ['M','F','I','C']){
 const group=entries.filter(row=>row.folder==='atlas'&&row.id.startsWith(code))
 for(let i=0;i<group.length;i+=4)batches[code+(i?i/4+1:'')]=group.slice(i,i+4)
}
const review=process.argv[2]?.slice(2)
if(review&&!Object.hasOwn(batches,review))throw Error('Unknown batch '+review)
const rows=review?batches[review].map(({id,title,folder})=>compile({
 id,title,group:'Drafts',source:read(id,folder)
})):collection()
const palette=require('../sdk/profiles.cjs').defaultProfile().palette.dark
const data=JSON.stringify({rows,palette,library:glyphs(rows)}).replaceAll('<','\\u003c')
const template=fs.readFileSync(__dirname+'/atlas.html','utf8')
const license=fs.readFileSync(__dirname+'/../vendor/MathJax-LICENSE.txt','utf8')
const out=__dirname+'/../output/gallery'
fs.mkdirSync(out,{recursive:true})
fs.writeFileSync(out+(review?'/'+review[0].toUpperCase()+review.slice(1)+'.html':'/D-Draw.html'),template.replace('/*DATA*/null',()=>data).replace('/*MOUNT*/',()=>mount.toString())+'\n<!-- MathJax\n'+license+'-->')
console.log(rows.length+' D Draw sources compiled and recovered')
