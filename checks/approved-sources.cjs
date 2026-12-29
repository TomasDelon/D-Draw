'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const hash=s=>require('node:crypto').createHash('sha256').update(s).digest('hex')
const file=process.argv[2]||path.join(__dirname,'../output/gallery/Approved.html')
const data=fs.readFileSync(file,'utf8').split('const {rows,palette,library}=')[1]
const {rows}=JSON.parse(data.split('\n')[0])
const keys=Object.keys(require('../gallery/selection.json'))
const mappings=fs.readFileSync(path.join(__dirname,'../docs/APPROVED-SOURCES.md'),'utf8')
 .split('\n').filter(line=>line.startsWith('| ')).slice(1).map(line=>line.split('|').slice(1,4).map(s=>s.trim()))
const catalog=new Map(require('../gallery/full.cjs').inventory().map(row=>[row.id,row]))
assert.equal(rows.length,keys.length)
assert.equal(mappings.length,keys.length)
const manifest={}
rows.forEach(({title,group,source,language},i)=>{
 const [reference,id,checks]=mappings[i]
 assert.equal(reference,title)
 assert.ok([title,group+'/'+title].includes(keys[i]),title)
 assert.ok(checks)
 assert.ok(id==='—'||catalog.get(id)?.source,id)
 manifest[keys[i]]={language:language||'D Draw',sha256:hash(source)}
})
assert.deepEqual(manifest,require('./approved-sources.json'))
console.log(rows.length,'references,',mappings.filter(row=>row[1]!=='—').length,'comparison candidates')
