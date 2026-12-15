'use strict'
// Regenerate grades only from completed checks on the same published payload.
const fs=require('node:fs'),assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const sha=value=>require('node:crypto').createHash('sha256').update(value).digest('hex')
const file=__dirname+'/../output/gallery/D-Draw.html'
const publication=fs.readFileSync(file,'utf8')
const rows=JSON.parse(publication.split('const {rows,palette,library}=')[1].split('\n')[0]).rows
const entries=require('./sources.json')
const {read}=require('./language.cjs')
const out=__dirname+'/EVIDENCE.md'
const link=name=>'['+name.replace(/\.cjs$/,'')+']('+name+')'
const math=new Map()
const decisions=require('./reading-decisions.cjs')(require('./reading-decisions.json'))
const env={...process.env}
delete env.ATLAS_ONLY
delete env.ATLAS_WIDTH
delete env.ZOOM_ONLY
delete env.TOUCH_ONLY
const run=(name,...args)=>{
 console.log('Checking '+name)
 return execFileSync(process.execPath,[__dirname+'/'+name,...args],{env,encoding:'utf8',maxBuffer:2**21})
}
function mark(ids,name){
 for(const id of ids){
  assert(entries.some(r=>r.id===id),id)
  math.set(id,link(name))
 }
}
function checkPublication(){
 assert.equal(rows.length,entries.length)
 assert.equal(sha(fs.readFileSync(file)),sha(publication),'Publication changed during checks')
 const byId=new Map(rows.map(r=>[r.id,r]))
 return entries.map(({id,folder})=>{
  const r=byId.get(id)
  assert.equal(read(id,folder),r.source,id+' stale source')
  return [r,sha(r.source),sha(require('node:zlib').gunzipSync(Buffer.from(r.svg,'base64')))]
 })
}
const version=()=>sha(JSON.stringify(checkPublication().map(([r,s,a])=>[r.id,s,a,r.format])))
if(process.argv.includes('--fingerprints')){
 for(const [r,source,svg] of checkPublication())console.log(JSON.stringify({id:r.id,source,svg}))
 process.exit(0)
}
if(!process.argv.includes('--write')){
 const report=fs.readFileSync(out,'utf8')
 const records=report.split('\n').filter(line=>line.startsWith('| ['))
 assert.equal(records.length,entries.length)
 checkPublication().forEach(([r,s,a],i)=>{
  const cells=records[i].split(' | ')
  assert(cells[0].startsWith('| ['+r.id+']('),r.id)
  assert.deepEqual(cells.slice(7,9).map(v=>v.replace(/ \|$/,'')),decisions(r.id,s,a),r.id+' stale reading or approval')
  assert.deepEqual(cells.slice(1,4),[s.slice(0,12),a.slice(0,12),'matched'],r.id)
 })
 assert(report.includes('Snapshot `'+version()+'`'),'Refresh the evidence for this publication')
 console.log(rows.length+' evidence records match the published sources and SVGs')
 process.exit(0)
}
checkPublication()
const circular='velocity-and-acceleration-in-circular-motion'
const from=process.argv.indexOf('--changed-from')
const scope=from<0?null:require('./changed-cards.cjs')(
 fs.readFileSync(process.argv[from+1],'utf8'),publication,fs.readFileSync(out,'utf8'),[circular])
const selection=scope?'^('+scope.changed.join('|')+')$':null
const tested=scope?rows.filter(r=>scope.changed.includes(r.id)):rows
if(scope)console.log('Retesting changed cards',scope.changed)
for(const test of ['test-atlas.cjs','test-review-models.cjs','test-reference-plane.cjs','test-reference-space.cjs','test-reference-applied.cjs']){
 const ids=run(test).split('\n').filter(l=>/^[a-zA-Z0-9-]+ passed$/.test(l)).map(l=>l.split(' ')[0])
 if(test==='test-atlas.cjs')assert.equal(ids.length,entries.filter(r=>r.folder==='atlas').length)
 mark(ids,test)
}
for(const [folder,test] of [['relations','test-relations.cjs'],['mechanics','test-mechanics-language.cjs'],['constructions','test-constructions.cjs']]){
 run(test)
 const ids=entries.filter(r=>r.folder===folder).map(r=>r.id)
 assert.equal(ids.length,4)
 mark(ids,test)
}
run('test-reading.cjs')
run('test-analysis-reading.cjs')
run('check-analysis-reading.cjs')
run('check-rotation.cjs')
run('check-live-rotation.cjs')
run('test-list-layout.cjs')
run('test-reading-guide.cjs')
run('test-schedules.cjs')
run('test-applied-boundaries.cjs')
run('test-spatial-boundaries.cjs')
const collection=run('check-collection.cjs')
assert(collection.includes(rows.length+' sources matched'))
const linked=['M01-A','M03-A','M03-B','M05-A','M10-A','I01-A','M15-A','M19-C']
mark(linked,'check-collection.cjs')
mark(['critical-angle','refraction-into-the-denser-medium','F08-A','voltage-divider','moving-load'],'test-local-symbols.cjs')
assert.equal(math.size,entries.length,entries.filter(r=>!math.has(r.id)).map(r=>r.id).join())
if(selection)env.ATLAS_ONLY=selection
const visual=run('check-atlas.cjs')
delete env.ATLAS_ONLY
for(const width of [1120,768,375])assert(visual.includes(width+' '+(selection||'full')+' '+tested.length+' cards checked'))
run('check-space-orbit.cjs')
const playback=run('check-circular-playback.cjs')
for(const theme of ['published','light','dark'])for(const width of [375,768,1120])assert(playback.includes(theme+' '+width+' '+circular+' 769 poses across two cycles passed'))
if(selection)env.ZOOM_ONLY=env.TOUCH_ONLY=selection
const gestures=require('./navigation-evidence.cjs')(tested,run('check-zoom.cjs','--report'))
require('./touch-evidence.cjs')(gestures,run('check-touch-matrix.cjs','--report'))
if(scope)for(const [id,grade] of scope.retained)gestures.set(id,grade)
for(const row of entries)if(row.folder==='atlas'||linked.includes(row.id))assert.equal(gestures.get(row.id),'zoom + drag',row.id)
const lines=['# Publication evidence','','Snapshot `'+version()+'`','',
 'Rebuild with `node gallery/review-evidence.cjs --write` after publication. Run without the flag to check the snapshot. See the [reading tasks and controls](REVIEW.md). Each fingerprint is the first 12 hexadecimal digits of SHA-256. A changed SVG requires a new review.','',
 'Source means the compiler matched the published source and SVG bytes. A linked math check covers selected invariants. Zoom covers wheel enlargement, both scale limits and background reset at two widths. Drag adds a first-handle move after enlargement with zoom preserved. Standalone pinch and keyboard zoom cover both themes at three widths. For cards with model handles each handle also moves by touch and keyboard and resets. Playback checks position and vector directions across two cycles. Layout checks SVG presence, selected local mark bounds and the code toggle at 375, 768 and 1120 pixels. Neither proves readability. Unknown means this run assigns no grade. A static export has no drag task. No user approval is inferred.','',
 '| Drawing | Source SHA | SVG SHA | Reproduction | Mathematics | Interaction | Layout | Title-hidden reading | User approval |',
 '|---|---|---|---|---|---|---|---|---|']
if(scope)lines.splice(8,0,'Browser checks repeated for '+scope.changed.join(', ')+'. Other interactive rows matched snapshot `'+scope.previous+'` byte for byte. The host, shared assets and card order matched. Mathematical suites and the source comparison ran on the entire collection.','')
for(const [r,s,a] of checkPublication()){
 const folder=entries.find(e=>e.id===r.id).folder||'review'
 const gesture=r.format==='static-svg'?'N/A':r.id===circular?'playback':gestures.get(r.id)||'unknown'
 lines.push('| ['+r.id+'](studies/'+folder+'/'+r.id+'.dd) | '+s.slice(0,12)+' | '+a.slice(0,12)+' | matched | '+(math.get(r.id)||'unknown')+' | '+gesture+' | sampled | '+decisions(r.id,s,a).join(' | ')+' |')
}
fs.writeFileSync(out,lines.join('\n')+'\n')
console.log(rows.length+' sources, '+math.size+' mathematical checks, '+gestures.size+' zoom checks, '+[...gestures.values()].filter(x=>x==='zoom + drag').length+' drag checks')
