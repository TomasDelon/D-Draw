'use strict'
const fs=require('node:fs'),path=require('node:path')
const {createHash}=require('node:crypto')
const {compile,read}=require('./language.cjs')
const {studies,readStudy}=require('../sdk/studies.cjs')
const {additions,curate}=require('./atelier.cjs')
const examples='../sdk/examples/'
const physical=['inertial-tank','ripple-light','damped-basin','breakwater','glass-interface','penumbra','bored-hub']
const worlds=require('./worlds.cjs')
const scenes={
  'Fluids, optics and solids':physical,
  'Mathematical dynamics':['lorenz','membrane','caustic','disk'],
  'Water and hydraulics':['tank','drop','press','flow','vessels','jet','float','standing','flask','island'],
  'Light and matter':['fire','salts','focus','relay']
}
const automata=['Parity','Nondeterminism','Epsilon closure','Pushdown stack','Timed transitions','Word paths','Abstract path','Initial and final sets','Unique initial state','Union','Concatenation','Iteration','State construction','Transition table','Connected machines','Counter']
function inventory(){
 const rows=[],seen=new Set()
 function add(row){
  const source=row.source.trim()
  // Typography cannot turn a previous construction into a new lesson.
  const key=source.replace(/^liveMath\(\)[;\s]+/,'')
  if(seen.has(key))return
  seen.add(key)
  rows.push({...row,source,language:true})
 }
 function folder(dir,group,prefix,files){
  const base=path.join(__dirname,dir)
  for(const name of files||fs.readdirSync(base).filter(f=>f.endsWith('.dd')).sort().map(f=>f.slice(0,-3))){
   const source=fs.readFileSync(path.join(base,name+'.dd'),'utf8')
   add({group,id:prefix+name,title:prefix==='machine-'?automata[Number(name)-1]:name.replaceAll('-',' '),source,language:true})
  }
 }
 for(const entry of worlds.entries())add(entry)
 for(const entry of require("./visual.cjs")())add(entry)
 for(const entry of require("./tl.cjs").entries())add(entry)
 for(const [group,files] of Object.entries(scenes))folder(examples+'scenes',group,'scene-',files)
 folder(examples+'verification/automata-tex','Automata · MathJax','machine-')
 for(const entry of require('./sources.json'))add({...entry,source:read(entry.id,entry.folder)})
 for(const [i,row] of require('./disciplines.json').entries())add({...row,id:'discipline-'+i,language:true})
 folder('studies','Spectroscopy','study-')
 for(const [id,title,group] of [...require('./recovered.json'),...require('./recovered-03.json')]){
  const file='verification/recovered/'+id+'.dd'
  add({id,title,group,file,source:fs.readFileSync(path.join(__dirname,examples,file),'utf8')})
 }
 for(const [dir,group] of Object.entries({'':'Euclidean geometry',topology150:'Topology',analysis150:'Analysis',lessons150:'Constructions',retired:'Moving geometry'}))
  folder(examples+'verification/'+dir,group,'example-'+dir+'-')
 folder('../checks/fixtures/mechanisms','Mechanisms','linkage-')
 folder('../checks/parity-sources','Spatial geometry','spatial-')
 for(const {key,title,group,mode} of studies){
  const source=readStudy(key)
  // Archive lookup commands aren't standalone editable drawings.
  if(!/^gallery\(/.test(source))add({id:'studio-'+key,title,group,format:mode,source,language:true})
 }
 for(const entry of additions())add(entry)
 // Keep historical SDK fixtures reproducible. The atlas can carry a revised
 // editable program for the same study without changing its original test.
 const revised=path.join(__dirname,'studies/reviewed')
 for(const file of fs.readdirSync(revised).filter(f=>f.endsWith('.dd'))){
  const row=rows.find(r=>r.id===file.slice(0,-3))
  if(!row)throw Error('Missing original for '+file)
  row.source=read(row.id,'reviewed')
  row.revised=true
 }
 return require('./variants.cjs')(curate(rows))
}
function build(mode,compileEntry=compile,iteration=require('./latest.json')){
 const rows=[],errors=[]
 const all=inventory()
 const fresh=!mode||mode==='latest'?new Set(require('./iteration.cjs').latest(all,iteration)):new Set()
 for(const entry of mode==='latest'?fresh:all){
  if(mode==='worlds'&&!entry.id.startsWith('world-'))continue
  if(mode==='physical'){
   if(entry.id==='lab-glass-spectrum'){
    entry.group='Fluids, optics and solids'
    delete entry.atelier
    delete entry.question
    delete entry.selection
   }else if(!entry.id.startsWith('scene-')||!physical.includes(entry.id.slice(6)))continue
  }
  if(mode==='selection'&&!entry.selection||mode==='new'&&!entry.atelier)continue
  const {language,question,selection,atelier,es,variant,variantOf,discipline}=entry
  try{rows.push({...compileEntry(entry),latest:fresh.has(entry)||undefined,language,question,selection,atelier,es,variant,variantOf,discipline})}
  catch(e){errors.push([entry.id,e.message.slice(0,130)])}
 }
 if(errors.length){console.table(errors);throw Error('Failed to compile '+errors.length+' drawings')}
 require('./related.cjs')(rows)
 const palette=require('../sdk/profiles.cjs').defaultProfile().palette.dark
 const {editor,workerSource}=require('./editor.cjs')
 const workbench='('+editor+')({el,tr,appearance,refresh(key){for(const c of document.querySelectorAll("article"))if(workbench.key(c.row)===key){unload(c);if(c.visible)load(c)}}})'
 const worker=workerSource()
 const siteTemplate=require('./site/template.cjs')
 const template=siteTemplate.atlas()
  .replace('/*WORLD_NAMES*/',()=>Object.values(worlds.catalog).map(([en,es])=>JSON.stringify(en)+':'+JSON.stringify(es)+',').join(''))
  .replace('/*CONTROL_FOCUS*/',()=>require('../sdk/control-focus.cjs').css)
  .replace('/*EDITOR*/null',()=>workbench)
 const license=fs.readFileSync(__dirname+'/../vendor/MathJax-LICENSE.txt','utf8')
 const out=__dirname+'/../output/'+(mode&&mode!=='latest'?'atelier':'gallery')
 fs.mkdirSync(out,{recursive:true})
 function write(file,rows,lang='en'){
 const data=JSON.stringify({rows,palette}).replaceAll('<','\\u003c')
 const online=file==='site/index.html'
 const landing=online||file==='D-Draw-Web.html'||file==='D-Draw-Website.html'?'home':file==='D-Draw-Gallery.html'||file==='D-Draw.html'?'gallery':'collection'
 let page=siteTemplate.website(template,landing,online?out+'/site':null)
 if(file==='site/index.html'){
  const bytes=Buffer.from(worker,'base64')
  const bundle='compiler-'+createHash('sha256').update(bytes).digest('hex')+'.bin'
  fs.writeFileSync(out+'/site/'+bundle,bytes)
  const first=rows.filter(r=>r.id===siteTemplate.featuredExperiments[0]).map(r=>r.svg)
  const preload='<script>try{if(!location.hash&&!localStorage.getItem("dd-appearance-v1"))for(const href of '+JSON.stringify(first)+'){const link=document.createElement("link");Object.assign(link,{rel:"preload",as:"fetch",crossOrigin:"anonymous",href});document.head.append(link)}}catch{}</script>'
  page=page.replace('<title>',preload+'<title>')
  page=page.replace('id="dd-compiler">/*COMPILER*/','id="dd-compiler" data-url="'+bundle+'">')
 }else page=page.replace('/*COMPILER*/',()=>worker)
 fs.writeFileSync(out+'/'+file,page.replace('<html lang="en">','<html lang="'+lang+'">').replace('/*DATA*/null',()=>data)+'\n<!-- MathJax\n'+license+'-->')
 }
 if(fresh.size){
  const updates=rows.filter(r=>r.latest).map(({related,...r})=>r)
  require('./related.cjs')(updates)
  write('D-Draw-'+iteration.name+'.html',updates,'es')
  if(iteration.name!==require('./latest.json').name)return
  write('Novedades.html',updates,'es')
  if(mode==='latest')return
 }
 if(mode){
  if(mode==='worlds')write('Worlds.html',rows,'es')
  else write(mode==='physical'?'Physical.html':mode==='selection'?'Selection.html':'Lab.html',rows)
  console.log(rows.length+' gallery sources compiled and recovered')
  return
 }
 const tl=rows.filter(r=>r.id.startsWith('tl-')).map(({related,...r})=>({...r,latest:true}))
 require('./related.cjs')(tl)
 write('TL.html',tl,'es')
 write('D-Draw-Gallery.html',rows)
 write('D-Draw.html',rows,'es')
 write('D-Draw-Web.html',rows,'es')
 write('D-Draw-Website.html',rows)
 const dir=out+'/site/drawings'
 fs.mkdirSync(dir,{recursive:true})
 const used=new Set()
 function asset(encoded){
  const bytes=Buffer.from(encoded,'base64')
  const name=createHash('sha256').update(bytes).digest('hex')+'.bin'
  used.add(name)
  fs.writeFileSync(dir+'/'+name,bytes)
  return 'drawings/'+name
 }
 write('site/index.html',rows.map(r=>({...r,svg:asset(r.svg),us:r.us&&asset(r.us)})))
 fs.writeFileSync(out+'/site/.nojekyll','')
 // Retire only generated, content-addressed files after writing the new index.
 for(const name of fs.readdirSync(dir))if(/^[a-f0-9]{64}\.bin$/.test(name)&&!used.has(name))fs.unlinkSync(path.join(dir,name))
 console.log(rows.length+' gallery sources compiled and recovered')
}
if(require.main===module)build(process.argv.includes('--latest')?'latest':process.argv.includes('--worlds')?'worlds':process.argv.includes('--physical')?'physical':process.argv.includes('--selection')?'selection':process.argv.includes('--new')?'new':undefined)
module.exports={inventory,build}
