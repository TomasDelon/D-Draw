const sdk=require(process.env.DDRAW_SDK||'../sdk')
const examples=require(process.env.DDRAW_SDK?process.env.DDRAW_SDK+'/examples/verification/domains.json':'../sdk/examples/verification/domains.json')
const assert=require('node:assert/strict')
const near=(x,y,t=1e-6)=>assert.ok(Math.abs(x-y)<t,x+' ≠ '+y)
const models={}
for(const [domain,source] of Object.entries(examples)){
 const format=['Mechanics','Optimization'].includes(domain)?'animated-svg':'interactive-svg'
 const revision=sdk.createRevision(source,{format,theme:'dark'})
 const svg=sdk.shareRevision(revision.manifest,revision.artifact)
 assert.equal(sdk.recoverRevision(svg).manifest.source.input,source)
 assert.doesNotMatch(svg,/NaN|Infinity(?=")/)
 models[domain]=sdk.expandDrawing(source).spec.objects
}
assert.equal(Object.keys(models).length,20)
assert.ok(models.Topology.S.faces.length>500)
const {K}=models['Differential geometry']
near(K.value[0],.5)
near(K.value[1],1)
near(models['Real analysis'].L.lines[0][64][1],.5**12)
near(models['Complex analysis'].C.residue[0],1)
assert.equal(models['Abstract algebra'].O.lines.length,4)
near(models['Number theory'].F.lines.at(-1).at(-1)[0],17/5)
near(models.Probability.P.lines.reduce((s,l)=>s+l[1][1],0),1)
assert.ok(Math.hypot(...models.Optimization.D.lines[0].at(-1))<.001)
near(models['Dynamical systems'].C.times.at(-1),20)
assert.ok(models['Fractal geometry'].M.lines.length>100)
near(models['Numerical analysis'].E.lines[0].at(-1)[1],(1+1/8)**8)
near(models['Fourier analysis'].S.lines[0][128][1],0,.01)
for(const [x,y] of models['Non-Euclidean geometry'].A.points)assert.ok(x*x+y*y<1)
near(models['Projective geometry'].P.lines[0][0][0],2)
near(models['Higher dimensions'].P.points[0][0],2)
near(models['Tensor calculus'].E.lines[0][0][1],.4)
const collision=sdk.sampleDrawing(examples.Mechanics,.5).observations.objects.D
near(collision.collisionTime,1.5)
near(collision.velocities[0][0],-1)
assert.ok(models.Electromagnetism.V.faces.flat().some(p=>p[2]<0))
near(Math.hypot(...models['Fluid dynamics'].S.lines[0].at(-1)),1)
near(Math.max(...models['Quantum mechanics'].P.faces.flat().map(p=>p[2])),1)
console.log('20 domain examples compiled, recovered and checked')
