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
batches.schedules=['C11-B','C11-C','C14-B','C14-C'].map(id=>entries.find(r=>r.id===id))
batches.glass=['M11-C','M12-A','M12-C','C10-C'].map(id=>entries.find(r=>r.id===id))
batches.plane=['triangle-altitude','pythagorean-squares','area-preserving-shear','varignon-s-parallelogram'].map(id=>entries.find(r=>r.id===id))
batches.trees=['C04-A','C04-B','C04-C','C07-A'].map(id=>entries.find(r=>r.id===id))
batches.paths=['C05-C','C07-C','C08-C','I06-C'].map(id=>entries.find(r=>r.id===id))
batches.memory=['C03-B','C03-C','C13-B','C05-A'].map(id=>entries.find(r=>r.id===id))
batches.cases=['M07-C','M08-A','M16-B','M19-B'].map(id=>entries.find(r=>r.id===id))
batches.lists=['C01-A','C02-A','C02-B','C02-C'].map(id=>entries.find(r=>r.id===id))
batches.pilot=['F06-A','M02-B','C01-A','C02-C'].map(id=>entries.find(r=>r.id===id))
batches.trace=['C05-A','C05-B','C05-C','C06-B'].map(id=>entries.find(r=>r.id===id))
batches.discrete=['C01-B','C02-B','I10-A','I08-C'].map(id=>entries.find(r=>r.id===id))
const review=process.argv[2]?.slice(2)
if(review&&!Object.hasOwn(batches,review))throw Error('Unknown batch '+review)
const rows=review?batches[review].map(({id,title,folder,format})=>compile({
 id,title,format,group:'Drafts',source:read(id,folder)
})):collection()
const palette=require('../sdk/profiles.cjs').defaultProfile().palette.dark
const data=JSON.stringify({rows,palette,library:glyphs(rows)}).replaceAll('<','\\u003c')
const template=fs.readFileSync(__dirname+'/atlas.html','utf8')
const license=fs.readFileSync(__dirname+'/../vendor/MathJax-LICENSE.txt','utf8')
const out=__dirname+'/../output/gallery'
fs.mkdirSync(out,{recursive:true})
fs.writeFileSync(out+(review?'/'+review[0].toUpperCase()+review.slice(1)+'.html':'/D-Draw.html'),template.replace('/*DATA*/null',()=>data).replace('/*MOUNT*/',()=>mount.toString())+'\n<!-- MathJax\n'+license+'-->')
console.log(rows.length+' D Draw sources compiled and recovered')
