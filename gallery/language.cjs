'use strict'
const fs=require('node:fs')
const {gzipSync}=require('node:zlib')
const sdk=require('../sdk')
const usIntervals=source=>source.replace(/^convention=fr$/gm,'convention=us').replace(/(\binterval\([^()]*,)fr\)/g,'$1us)')
function compile({group,title,source,format='interactive-svg',id}){
 if(typeof source!=='string'||/\bgallery\s*\(|<svg\b|<script\b/.test(source))throw Error('Expected D Draw source for '+title)
 const options={theme:'dark',format}
 const {manifest,artifact}=sdk.createRevision(source,options)
 const portable=sdk.shareRevision(manifest,artifact)
 const restored=sdk.recoverRevision(portable)
 if(restored.manifest.source.input!==source||restored.artifact!==artifact||sdk.generateDiagram(source,options).svg!==artifact)throw Error('Source mismatch '+title)
 const row={group,title,id,source,format,svg:gzipSync(artifact).toString('base64')}
 const usSource=usIntervals(source)
 if(usSource!==source){
  row.usSource=usSource
  row.us=compile({group,title,id,source:usSource,format}).svg
 }
 return row
}
function read(id,folder='review'){
 return fs.readFileSync(__dirname+'/studies/'+folder+'/'+id+'.dd','utf8').trim()
}
function collection(){
 const entries=require('./sources.json')
 return entries.map(({id,...entry})=>{
  try{return compile({...entry,id,source:read(id,entry.folder)})}
  catch(e){throw Error(id+' '+e.message)}
 })
}
module.exports={collection,compile,read,usIntervals}
