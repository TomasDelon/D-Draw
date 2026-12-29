'use strict'
const fs=require('node:fs'),sdk=require('../../../sdk')
const read=file=>fs.readFileSync(__dirname+'/'+file,'utf8')
const data=Array.from({length:8},(_,i)=>{
 const body=read('0'+(i+1)+'.dd')
 const source=body.replace('\n','\n'+read('shared.dd'))
 const svg=sdk.generateDiagram(source,{theme:'dark',format:'interactive-svg'}).svg
 return {source,svg}
})
const out=__dirname+'/../../../output/gallery/Effects-preview.html'
fs.mkdirSync(__dirname+"/../../../output/gallery",{recursive:true})
fs.writeFileSync(out,read('prototype.html').replace('/*DATA*/',()=>JSON.stringify(data).replaceAll('<','\\u003c')))
console.log(out)
