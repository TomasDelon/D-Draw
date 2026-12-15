'use strict'
const fs=require('node:fs')
const assert=require('node:assert/strict')
const entries=require('./sources.json')
const {read}=require('./language.cjs')
const ideas=fs.readFileSync(__dirname+'/IDEAS.md','utf8')
const rows=ideas.split('\n').filter(l=>/^\| [MCIF]\d\d ·/.test(l))
const planned=new Set(),mapped=new Map()
assert.equal(new Set(entries.map(r=>r.id)).size,entries.length)
for(const entry of entries){
 const id=entry.idea||(/^[MCIF]\d\d-[ABC]$/.test(entry.id)&&entry.id)
 if(!id)continue
 assert(!mapped.has(id),id)
 assert(read(entry.id,entry.folder).trim())
 mapped.set(id,entry)
}
const lines=[]
for(const line of rows){
 const [group,...items]=line.split('|').slice(1,-1).map(s=>s.trim())
 assert.equal(items.length,3,group)
 lines.push('','## '+group,'')
 items.forEach((s,i)=>{
  const id=group.slice(0,3)+'-'+'ABC'[i],entry=mapped.get(id)
  assert(!planned.has(id))
  planned.add(id)
  const link=entry?'[Fuente](studies/'+(entry.folder||'review')+'/'+entry.id+'.dd)':'Pendiente'
  lines.push('- '+id+' · '+link+' · '+s)
 })
}
assert.equal(planned.size,192)
for(const id of mapped.keys())assert(planned.has(id),id)
const summary=[
 '# Plan de la galería científica','',
 'El atlas incluye '+entries.length+' dibujos. Hay '+mapped.size+' propuestas con fuente asociada de las '+planned.size+' de [IDEAS](IDEAS.md). Quedan '+(planned.size-mapped.size)+' sin asociación. Los otros '+(entries.length-mapped.size)+' dibujos tienen objetivos propios o cubren solo parte de una propuesta. Una fuente asociada identifica una implementación, sin implicar aprobación del usuario.','',
 '## Orden de trabajo','',
 '1. Comprobar los extremos y las degeneraciones antes de añadir variantes. Revisar la lectura en reposo y durante el movimiento.',
 '2. Completar primero las filas que ya tienen ejemplos, conservando el orden A, B y C dentro de cada tema.',
 '3. Para las demás filas, empezar por A. Reutilizar geometría, relaciones y parámetros del lenguaje. Separar las decisiones de presentación de las operaciones matemáticas.',
 '4. Para cada lote, contrastar las propiedades con cálculos independientes, compilar y recuperar las fuentes, inspeccionar los símbolos, probar los gestos en dos tamaños y revisar antes de publicar.',
 '', 'Se regenera con `node gallery/coverage.cjs --write`. El comando sin argumentos comprueba si el plan está actualizado.'
]
const output=[...summary,...lines,''].join('\n')
const file=__dirname+'/COVERAGE.md'
if(process.argv.includes('--write'))fs.writeFileSync(file,output)
else assert.equal(fs.readFileSync(file,'utf8'),output,'Regenerate gallery coverage')
console.log(summary[2])
