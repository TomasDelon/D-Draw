// Package editable sources, never rendered gallery artifacts. Use existing SDK
// files directly so edits to a scene or study don't leave a stale second copy.
const {inventory}=require('./full.cjs')
const fs=require('node:fs'),path=require('node:path')
const entries=inventory().map(({id,group,title,source,revised,es,question,format='interactive-svg',file})=>{
 if(revised)file=undefined
 else if(id.startsWith('scene-'))file='scenes/'+id.slice(6)+'.dd'
 else if(id.startsWith('machine-'))file='verification/automata-tex/'+id.slice(8)+'.dd'
 else if(id.startsWith('studio-')&&!id.startsWith('studio-gallery-'))file='studies/'+id.slice(7)+'.dd'
 if(file&&fs.readFileSync(path.join(__dirname,'../sdk/examples',file),'utf8').trim()!==source)throw Error(id)
 const operations=[...new Set(Array.from(source.matchAll(/\b(\w+)\s*\(/g),m=>m[1]))].join(' ')
 return {id,group,title,...(es||question?{hints:[...(es||[]),question].join(' ').trim()}:{}),operations,mode:format.split('-')[0],...(file?{file}:{source})}
})
const file=path.join(__dirname,'../sdk/examples/author-index.json')
const data='[\n'+entries.map(r=>JSON.stringify(r)).join(',\n')+'\n]\n'
if(process.argv.includes('--check'))require('node:assert').ok(fs.readFileSync(file,'utf8')===data,'Run node gallery/author-index.cjs')
else fs.writeFileSync(file,data)
