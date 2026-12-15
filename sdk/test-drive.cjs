const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const base='A=drag(0,0,-4,4,-4,4);B=(4,0);M=mid(A,B);segment(A,B);'
for(const [drawing,id] of [[base+'drive(M)','M'],[base+'Q=rotate(A,90,B);drive(Q)','Q'],[base.replace('B=','B=drag')+'drive(M,B)','M']]){
 const rev=sdk.createRevision(drawing,{format:'interactive-svg'})
 assert.ok(sdk.expandDrawing(drawing).spec.points.find(p=>p.id===id).driver)
 sdk.rebuildRevision(rev.manifest)
}
for(const s of [base.replace('B=','B=drag')+'drive(M)',base+'drive(M,B)',base+'drive(M,A);drive(M,A)',base+'Q=shift(M,2,1);drive(Q,A)'])assert.throws(()=>sdk.expandDrawing(s),/drive/)
