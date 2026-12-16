'use strict'
const fs=require('node:fs'),path=require('node:path')
const {createHash}=require('node:crypto')
const {compile,read}=require('./language.cjs')
const {studies,readStudy}=require('../sdk/studies.cjs')
const {glyphs,mount}=require('./math-labels.cjs')
const examples='../sdk/examples/'
const scenes={
  'Mathematical dynamics':['lorenz','membrane','caustic','disk'],
  'Water and hydraulics':['tank','drop','press','flow','vessels','jet','float','standing','flask','island'],
  'Light and matter':['fire','salts','focus','relay']
}
const automata=['Parity','Nondeterminism','Epsilon closure','Pushdown stack','Timed transitions','Word paths','Abstract path','Initial and final sets','Unique initial state','Union','Concatenation','Iteration','State construction','Transition table','Connected machines','Counter']
function inventory(){
 const rows=[],seen=new Set()
 function add(row){
  const source=row.source.trim()
  if(seen.has(source))return
  seen.add(source)
  rows.push({...row,source})
 }
 function folder(dir,group,prefix,files){
  const base=path.join(__dirname,dir)
  for(const name of files||fs.readdirSync(base).filter(f=>f.endsWith('.dd')).sort().map(f=>f.slice(0,-3))){
   const source=fs.readFileSync(path.join(base,name+'.dd'),'utf8')
   add({group,id:prefix+name,title:prefix==='machine-'?automata[Number(name)-1]:name.replaceAll('-',' '),source,language:true})
  }
 }
 for(const [group,files] of Object.entries(scenes))folder(examples+'scenes',group,'scene-',files)
 folder(examples+'verification/automata-tex','Automata · MathJax','machine-')
 for(const entry of require('./sources.json'))add({...entry,source:read(entry.id,entry.folder)})
 for(const [i,row] of require('./disciplines.json').entries())add({...row,id:'discipline-'+i,language:true})
 folder('studies','Spectroscopy','study-')
 for(const [dir,group] of Object.entries({'':'Euclidean geometry',topology150:'Topology',analysis150:'Analysis',lessons150:'Constructions',retired:'Moving geometry'}))
  folder(examples+'verification/'+dir,group,'example-'+dir+'-')
 folder('../checks/fixtures/mechanisms','Mechanisms','linkage-')
 folder('../checks/parity-sources','Spatial geometry','spatial-')
 for(const {key,title,group,mode} of studies){
  const source=readStudy(key)
  // Archive lookup commands aren't standalone editable drawings.
  if(!/^gallery\(/.test(source))add({id:'studio-'+key,title,group,format:mode,source,language:true})
 }
 return rows
}
function build(){
 const rows=[],errors=[]
 for(const entry of inventory()){
  try{rows.push({...compile(entry),language:entry.language})}
  catch(e){errors.push([entry.id,e.message.slice(0,130)])}
 }
 if(errors.length){console.table(errors);throw Error('Failed to compile '+errors.length+' drawings')}
 const palette=require('../sdk/profiles.cjs').defaultProfile().palette.dark
 const library=glyphs(rows.filter(r=>!r.language))
 const template=fs.readFileSync(__dirname+'/atlas.html','utf8')
 const license=fs.readFileSync(__dirname+'/../vendor/MathJax-LICENSE.txt','utf8')
 const out=__dirname+'/../output/gallery'
 fs.mkdirSync(out,{recursive:true})
 function write(file,rows){
 const data=JSON.stringify({rows,palette,library}).replaceAll('<','\\u003c')
 fs.writeFileSync(out+'/'+file,template.replace('/*DATA*/null',()=>data).replace('/*MOUNT*/',()=>mount.toString())+'\n<!-- MathJax\n'+license+'-->')
 }
 write('D-Draw-Gallery.html',rows)
 const dir=out+'/site/drawings'
 fs.mkdirSync(dir,{recursive:true})
 function asset(encoded){
  const bytes=Buffer.from(encoded,'base64')
  const name=createHash('sha256').update(bytes).digest('hex')+'.bin'
  fs.writeFileSync(dir+'/'+name,bytes)
  return 'drawings/'+name
 }
 write('site/index.html',rows.map(r=>({...r,svg:asset(r.svg),us:r.us&&asset(r.us)})))
 fs.writeFileSync(out+'/site/.nojekyll','')
 console.log(rows.length+' gallery sources compiled and recovered')
}
if(require.main===module)build()
module.exports={inventory}
