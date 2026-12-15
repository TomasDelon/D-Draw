'use strict'
const fs=require('node:fs')
const {glyphs,mount}=require('./math-labels.cjs')
const rows=require('./language.cjs').collection()
const palette=require('../sdk/profiles.cjs').defaultProfile().palette.dark
const data=JSON.stringify({rows,palette,library:glyphs(rows)}).replaceAll('<','\\u003c')
const template=fs.readFileSync(__dirname+'/atlas.html','utf8')
const license=fs.readFileSync(__dirname+'/../vendor/MathJax-LICENSE.txt','utf8')
const out=__dirname+'/../output/gallery'
fs.mkdirSync(out,{recursive:true})
fs.writeFileSync(out+'/D-Draw.html',template.replace('/*DATA*/null',()=>data).replace('/*MOUNT*/',()=>mount.toString())+'\n<!-- MathJax\n'+license+'-->')
console.log(rows.length+' D Draw sources compiled and recovered')
