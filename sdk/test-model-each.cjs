'use strict'
const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const row='model();n=steps(1,0,size(data));data=list(9,7,5);each(i,data,v_i=calc(item(data,i)),P_i=dot(i,v_i));show(each(i,data,P_i.focus,integerTag(P_i,v_i,0,.2).ink))'
const o=sdk.sampleDrawing(row,0).observations.objects
assert.deepEqual(o.P_2.points,[[2,5,0]])
assert.deepEqual(sdk.sampleDrawing(row.replace('7,5','7,5,2'),.5).observations.objects.P_3.points,[[3,2,0]])
const walk='model();n=steps(1,0,2);data=list(8,5,3);pos=calc(0);advance(n,let(next,pos+1),swap(data,pos,next),set(pos,next));P=dot(pos,0);show(P)'
assert.deepEqual({...sdk.sampleDrawing(walk,.5).observations.values},{data:[5,3,8],pos:2})
const ids=walk.replace('pos=calc','order=indices(data);pos=calc').replace('swap(data,pos,next)','swap(data,pos,next),swap(order,pos,next)')
assert.deepEqual(sdk.sampleDrawing(ids,.5).observations.values.order,[1,2,0])
const longRow=row.replace('9,7,5',Array.from({length:17},(_,i)=>i).join())
assert.equal(sdk.sampleDrawing(longRow,0).observations.objects.P_16.points[0][1],16)
assert.throws(()=>sdk.sampleDrawing(row.replace('each(i,data','each(n,data'),0),/fresh each/)
assert.throws(()=>sdk.sampleDrawing(row.replace('each(i,data','each(i,missing'),0),/declared list/)
assert.throws(()=>sdk.sampleDrawing(row.replace('9,7,5',Array(128).fill(1).join()),0),/expansion exceeds/)
assert.throws(()=>sdk.sampleDrawing(walk.replace('let(next,pos+1)','let(pos,pos+1)'),0),/freshName/)
for(const format of ['static-svg','interactive-svg','animated-svg']){
 const {manifest,artifact}=sdk.createRevision(row,{format})
 assert.equal(sdk.recoverRevision(sdk.shareRevision(manifest,artifact)).manifest.source.input,row)
}
