const assert=require('node:assert/strict')
const surface=require('./model-surface.cjs')
const {expr}=require('./lab-api.cjs')('light')
const objects={A:{faces:[[[0,0,0],[1,0,0],[0,1,0]]]},G:{f:(x,y)=>x*x+2*y*y,lo:-2,hi:2}}
const ctx={number:s=>expr(s,[])(),get:n=>objects[n],mesh:o=>o.faces,resolution:8,bounds:[-2,2,-2,2,-2,2]}
assert.equal(surface('unknown',[],ctx),undefined)
const exploded=surface('explode',['A','1'],ctx)
assert.equal(exploded.faces.length,1)
assert.ok(exploded.faces[0][0][2]>0)
const patch=surface('patch',['u','v','u*v','-1','1','-1','1'],ctx)
objects.P=patch
assert.equal(patch.faces.length,64)
assert.deepEqual(surface('uvPoint',['P','.5','-.5'],ctx).points[0],[.5,-.5,-.25])
const cut=surface('sectionMesh',['A','1','0','0','.5'],ctx)
assert.equal(cut.lines.length,1)
assert.deepEqual(cut.lines[0],[[.5,0,0],[.5,.5,0]])
const principal=surface('principal',['G','0','0'],ctx)
assert.ok(Math.abs(principal.value[0]-2)<1e-5 && Math.abs(principal.value[1]-4)<1e-5)
objects.S={field:true,faces:[[[0,0,0],[1,0,0],[1,1,0],[0,1,0]],[[1,0,0],[1,0,1],[1,1,1],[1,1,0]]]}
assert.equal(surface('sectionMesh',['S','0','1','0','.5'],ctx).lines.length,2)
assert.equal(surface('sectionMesh',['S','1','0','0','3'],ctx).lines.length,0)
assert.throws(()=>surface('sectionMesh',['S','0','0','0','0'],ctx),/nonzero/)
assert.throws(()=>surface('uvPoint',['P','2','0'],ctx),/outside/)
objects.Plane={f:(x,y)=>2*x+3*y,lo:-2,hi:2}
assert.ok(surface('principal',['Plane','0','0'],ctx).value.every(v=>Math.abs(v)<1e-6))
objects.Saddle={f:(x,y)=>x*x-y*y,lo:-2,hi:2}
const saddle=surface('principal',['Saddle','0','0'],ctx).value
assert.ok(Math.abs(saddle[0]+2)<1e-5 && Math.abs(saddle[1]-2)<1e-5)
