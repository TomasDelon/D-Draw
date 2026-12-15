'use strict'
const fs=require('node:fs')
const {glyphs,mount}=require('./math-labels.cjs')
const {compile,collection}=require('./language.cjs')
const review=process.argv.includes('--mechanics')
const rows=review?['spring','pendulum','incline','rolling'].map((id,i)=>compile({
 id,title:['Spring displacement','Pendulum at release','Frictionless incline','Rolling without slipping'][i],
 group:'Drafts',source:fs.readFileSync(__dirname+'/studies/mechanics/'+id+'.dd','utf8').trim()
})):collection()
const palette=require('../sdk/profiles.cjs').defaultProfile().palette.dark
const data=JSON.stringify({rows,palette,library:glyphs(rows)}).replaceAll('<','\\u003c')
const template=fs.readFileSync(__dirname+'/atlas.html','utf8')
const license=fs.readFileSync(__dirname+'/../vendor/MathJax-LICENSE.txt','utf8')
const out=__dirname+'/../output/gallery'
fs.mkdirSync(out,{recursive:true})
fs.writeFileSync(out+(review?'/Mechanics.html':'/D-Draw.html'),template.replace('/*DATA*/null',()=>data).replace('/*MOUNT*/',()=>mount.toString())+'\n<!-- MathJax\n'+license+'-->')
console.log(rows.length+' D Draw sources compiled and recovered')
