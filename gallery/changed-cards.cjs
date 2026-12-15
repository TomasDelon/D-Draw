'use strict'
const assert=require('node:assert/strict')
const sha=value=>require('node:crypto').createHash('sha256').update(value).digest('hex')
const svg=row=>require('node:zlib').gunzipSync(Buffer.from(row.svg,'base64'))
const marker='const {rows,palette,library}='
function inventory(html){
 const data=html.split(marker)[1]?.split('\n')[0]
 assert(data,'Missing publication payload')
 const {rows}=JSON.parse(data)
 const distinct=new Set(rows.map(r=>r.id))
 assert.equal(distinct.size,rows.length)
 const snapshot=sha(JSON.stringify(rows.map(r=>[r.id,sha(r.source),sha(svg(r)),r.format])))
 return {data,rows,snapshot}
}
// Carry forward browser checks only when the old publication is linked to
// its evidence and removing changed source/SVG pairs yields identical HTML.
module.exports=function changedCards(previous,current,report,playbackIds=[]){
 const old=inventory(previous),now=inventory(current)
 assert(report.includes('Snapshot `'+old.snapshot+'`'),'Previous snapshot mismatch')
 assert(report.includes('Standalone pinch and keyboard zoom cover both themes'),'Prior touch results missing')
 assert.equal(old.rows.length,now.rows.length)
 const changed=[],retained=new Map()
 const records=report.split('\n').filter(l=>l.startsWith('| ['))
 assert.equal(records.length,old.rows.length)
 for(const [i,row] of now.rows.entries()){
  const prior=old.rows[i],id=row.id
  assert.equal(prior.id,id)
  const cells=records[i].split(' | ')
  assert(cells[0].startsWith('| ['+id+']('))
  assert.deepEqual(cells.slice(1,4),[sha(prior.source).slice(0,12),sha(svg(prior)).slice(0,12),'matched'])
  assert.equal(cells[6],'sampled')
  if(row.source!==prior.source||row.svg!==prior.svg){
   assert.equal(row.format,prior.format,'Use full refresh for a changed format')
   assert(row.format==='interactive-svg'||row.format==='animated-svg'&&playbackIds.includes(id),
    'Changed animation needs a dedicated playback check')
   assert(/^[a-zA-Z0-9-]+$/.test(id))
   changed.push(id)
   if(row.usSource!==prior.usSource){
    const {usIntervals}=require('./language.cjs')
    assert(row.us&&row.us===prior.us&&row.svg===prior.svg,'Recheck both interval payloads in full')
    for(const entry of [prior,row]){
     assert.notEqual(entry.source,entry.usSource)
     assert.equal(entry.usSource,usIntervals(entry.source))
    }
    row.usSource=prior.usSource
   }
   row.source=prior.source
   row.svg=prior.svg
  }else if(row.format==='interactive-svg'){
   assert(['zoom','zoom + drag'].includes(cells[5]),'Missing previous gesture result for '+id)
   retained.set(id,cells[5])
  }
 }
 assert(changed.length,'No changed cards detected')
 const data=JSON.parse(now.data)
 data.rows=now.rows
 const restored=current.replace(now.data,()=>JSON.stringify(data).replaceAll('<','\\u003c'))
 assert(sha(restored)===sha(previous),'Host, order, metadata or shared resources changed. Run a full refresh.')
 return {changed,retained,previous:old.snapshot}
}
