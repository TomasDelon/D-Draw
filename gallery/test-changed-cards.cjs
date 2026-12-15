'use strict'
const assert=require('node:assert/strict')
const changed=require('./changed-cards.cjs')
const sha=v=>require('node:crypto').createHash('sha256').update(v).digest('hex')
const svg=v=>require('node:zlib').gzipSync(v).toString('base64')
const rows=['A','B'].map(id=>({id,source:id,svg:svg(id),format:'interactive-svg'}))
const html=r=>'const {rows,palette,library}='+JSON.stringify({rows:r})+'\n'
const snap=sha(JSON.stringify(rows.map(r=>[r.id,sha(r.id),sha(r.id),r.format])))
const report=['Snapshot `'+snap+'`','Standalone pinch and keyboard zoom cover both themes',...rows.map(({id})=>
 '| ['+id+'](source) | '+sha(id).slice(0,12)+' | '+sha(id).slice(0,12)+' | matched | test | zoom | sampled | unknown | unknown |')].join('\n')
const next=rows.map((r,i)=>i?r:{...r,source:'a',svg:svg('a')})
const diff=changed(html(rows),html(next),report)
assert.deepEqual(diff.changed,['A'])
assert.deepEqual([...diff.retained],[['B','zoom']])
for(const bad of [html(rows),html(next)+'host',html([...next].reverse()),html(next.slice(0,1)),html([next[0],next[0]]),
 html([{...next[0],title:'new'},next[1]]),html([{...next[0],format:'animated-svg'},next[1]])]){
 assert.throws(()=>changed(html(rows),bad,report))
}
for(const text of [report.replace(snap,'stale'),report.replace('Standalone','Missing'),report.replaceAll(' | zoom |',' | unknown |')]){
 assert.throws(()=>changed(html(rows),html(next),text))
}
console.log('Scoped browser evidence rejects changed host, metadata, order, missing results and stale snapshots')
const motion=rows.map((r,i)=>i?r:{...r,format:'animated-svg'})
const motionNext=next.map((r,i)=>i?r:{...r,format:'animated-svg'})
const motionReport=report.replace(snap,sha(JSON.stringify(motion.map(r=>[r.id,sha(r.id),sha(r.id),r.format]))))
assert.throws(()=>changed(html(motion),html(motionNext),motionReport))
assert.throws(()=>changed(html(motion),html(motionNext),motionReport,['B']))
assert.throws(()=>changed(html(motion),html(next),motionReport,['A']))
assert.deepEqual(changed(html(motion),html(motionNext),motionReport,['A']).changed,['A'])
// A playback-only source edit can leave both interactive payloads unchanged.
// The second source must still be exactly the derived US convention.
const dual=(prefix='')=>({...rows[0],source:prefix+'interval(L,R,.1,fr)',usSource:prefix+'interval(L,R,.1,us)',us:svg('US')})
const dualReport=report.replace(snap,sha(JSON.stringify([dual(),rows[1]].map(r=>[r.id,sha(r.source),sha(r.id),r.format])))).replace(sha('A').slice(0,12),sha(dual().source).slice(0,12))
const scope=r=>changed(html([dual(),rows[1]]),html([r,rows[1]]),dualReport)
assert.deepEqual(scope(dual('reverse(b);')).changed,['A'])
assert.throws(()=>scope({...dual('another;'),usSource:'wrong'}))
assert.throws(()=>scope({...dual('another;'),us:svg('edited')}))
