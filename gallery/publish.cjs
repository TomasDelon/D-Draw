'use strict'
const fs=require('node:fs')
const {glyphs,mount}=require('./math-labels.cjs')
const {compile,collection,read}=require('./language.cjs')
const batches={
 relations:Object.entries({eigen:'Transformación lineal y vectores propios',uniform:'Continuidad uniforme',volume:'Integral doble sobre un disco',product:'Convolución de gaussianas'}).map(([id,title])=>({id,title})),
 optics:require('./sources.json').filter(row=>row.group==='Ondas y óptica').map(row=>({...row,folder:'review'})),
 mechanics:require('./sources.json').filter(row=>row.folder==='mechanics'),
 constructions:Object.entries({curvature:'Círculo osculador',mirror:'Imagen virtual',robot:'Cinemática inversa',convolution:'Convolución de pulsos'}).map(([id,title])=>({id,title}))
}
const review=Object.keys(batches).find(key=>process.argv.includes('--'+key))
const rows=review?batches[review].map(({id,title,folder})=>compile({
 id,title,group:'Drafts',source:read(id,folder||review)
})):collection()
const palette=require('../sdk/profiles.cjs').defaultProfile().palette.dark
const data=JSON.stringify({rows,palette,library:glyphs(rows)}).replaceAll('<','\\u003c')
const template=fs.readFileSync(__dirname+'/atlas.html','utf8')
const license=fs.readFileSync(__dirname+'/../vendor/MathJax-LICENSE.txt','utf8')
const out=__dirname+'/../output/gallery'
fs.mkdirSync(out,{recursive:true})
fs.writeFileSync(out+(review?'/'+review[0].toUpperCase()+review.slice(1)+'.html':'/D-Draw.html'),template.replace('/*DATA*/null',()=>data).replace('/*MOUNT*/',()=>mount.toString())+'\n<!-- MathJax\n'+license+'-->')
console.log(rows.length+' D Draw sources compiled and recovered')
