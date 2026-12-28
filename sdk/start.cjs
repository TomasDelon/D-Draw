// Authoring adapter only. No catalog lookup in compilation or playback.
const fs=require('node:fs'),path=require('node:path')
const catalog=require('./examples/author-index.json')
const normalize=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
const terms={
 seno:'sine',coseno:'cosine',fuego:'fire',llama:'fire',vela:'fire',viento:'wind',sales:'salts',membrana:'membrane',agua:'water',
 gota:'drop',prensa:'press',pila:'pushdown',automata:'automata',contador:'counter',rueda:'rolling',
 pendulum:'pendulo',double:'doble',resorte:'spring',caustica:'caustic',disco:'disk',hiperbolico:'disk'
}
function words(text){
 return normalize(text).split(/[^a-z0-9]+/).filter(Boolean).map(t=>Object.hasOwn(terms,t)?terms[t]:t)
}
function read(entry){
 return entry.file?fs.readFileSync(path.join(__dirname,'examples',entry.file),'utf8').trim():entry.source
}
function find(query){
 const tokens=words(query)
 if(!tokens.length||query.length>120)throw Error('Use find with a title, operation or topic (up to 120 characters)')
 const matches=[]
 for(const row of catalog){
  const title=words(row.id+' '+row.title),group=words(row.group),hints=words(row.hints||'')
  const weights=tokens.map(t=>title.includes(t)?5:group.includes(t)?2:hints.includes(t)?1:0)
  const source=weights.includes(0)?words(row.operations):[]
  if(weights.some((n,i)=>!n&&!source.includes(tokens[i])))continue
  matches.push({row,score:row.id.toLowerCase()===query.toLowerCase()?Infinity:weights.reduce((a,b)=>a+b,0)})
 }
 return matches.sort((a,b)=>b.score-a.score||Number(!!b.row.hints)-Number(!!a.row.hints)).slice(0,3).map(({row})=>{
  const controls=bindings(read(row)).map(b=>b.text).join(' ')
  return [row.id,row.mode,row.title,controls.slice(0,80)].filter(Boolean).join('\t')
 }).join('\n')
}
// A scalar edit changes only the initial value, never the domain, geometry
// references or the presentation. Skip quoted labels and comment contents.
function bindings(source){
 const result=[]
 const scan=/\/\/[^;\r\n]*|"(?:\\.|[^"\\])*"|#[^\r\n]*|(?:^|[;\n])[ \t]*([a-zA-Z]\w*\s*=\s*(?:drag|steps|parameter|choice)\()([^;\n]*?)\)(?=[ \t]*(?:[;\r\n#]|$))/g
 for(const m of source.matchAll(scan)){
  if(!m[1])continue
  const fields=require('./lab-api.cjs')().args(m[2])
  if(fields.length!==3)continue
  const start=m.index+m[0].length-m[2].length-1
  result.push({key:m[1].split('=')[0].trim(),text:m[1]+m[2]+')',start,end:start+m[2].indexOf(fields[0])+fields[0].length})
 }
 return result
}
function adjust(source,edits){
 const values=new Map()
 for(const edit of edits){
  const pair=/^([A-Za-z]\w*)=([-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)$/i.exec(edit)
  if(!pair||!Number.isFinite(Number(pair[2])))throw Error('Use name=number for a scalar control')
  if(values.has(pair[1]))throw Error('Repeated edit for '+pair[1])
  values.set(pair[1],pair[2])
 }
 if(!values.size)return source
 let next=source
 const slots=bindings(source)
 // Control defaults can be expressions. Literal scene parameters share
 // the structured editor's exact source spans, including the outer scope.
 if(values.size&&/^\s*scene\(/.test(source)){
  for(const {target,path,span} of require('./intent-scene.cjs').inputs(source)){
   if(!path.length&&values.has(target))slots.push({key:target,...span})
  }
  slots.sort((a,b)=>a.start-b.start)
 }
 for(const key of values.keys()){
  const count=slots.filter(b=>b.key===key).length
  if(!count)throw Error('Unknown scalar control '+key)
  if(count>1)throw Error('Ambiguous control '+key)
 }
 for(const {key,start,end} of slots.reverse()){
  if(values.has(key))next=next.slice(0,start)+values.get(key)+next.slice(end)
 }
 return next
}
module.exports=function run(cmd,args){
 if(cmd==='find')return console.log(find(args.join(' '))||'No matches')
 const [id,output,...edits]=args
 if(!id||!output||!(/\.(dd|svg)$/).test(output))throw Error('Use start <id|source.dd> output.dd|output.svg [name=value ...]')
 const row=catalog.find(r=>r.id===id)
 if(!row&&!id.endsWith('.dd'))throw Error('Unknown example. Run find with a topic or operation')
 let src=row?read(row):fs.readFileSync(id,'utf8').trim()
 if(edits[0]==='--variant'){
  if(!row)throw Error('Use an example ID for a variation')
  edits.shift()
  src=require('./example-variant.cjs').vary(id,src)
 }
 const option=edits.indexOf('--mode')
 let mode=row?.mode||'interactive'
 if(option>=0)mode=edits.splice(option,2)[1]
 if(!['static','interactive','animated'].includes(mode))throw Error('Choose static, interactive or animated')
 const source=edits.includes('--word')
  ?require('./machine-program.cjs').withWord(src,...require('./program-cli.cjs').machineArgs(edits))
  :adjust(src,edits)
 const revision=require('./revision.cjs').createRevision(source,{theme:'dark',format:mode+'-svg'})
 const {deliver,writeNew}=require('./revision-cli.cjs')
 if(output.endsWith('.svg'))return deliver(revision,output,output.slice(0,-4)+'.json',{},true)
 writeNew(output,source+'\n')
 console.log(output)
}
