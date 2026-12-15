// Both independent submissions were identical. Preserve the strings including the edits.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const pack=path.resolve(process.env.DDRAW_SDK||'output/150/release/build/package')
const sdk=require(pack),run=require('node:child_process').spawnSync
const cases=[
 ['static','A=(0,0);B=(8,0);C=(3,5);triangle(A,B,C);H=altitude(C,A,B).dash;median(A,B,C);names()','A=(0,0);B=(8,0);C=(3,6);triangle(A,B,C);H=altitude(C,A,B).dash;median(A,B,C);names()'],
 ['animated','O=(0,0);P=on(O,3,0);circle(O,3);vector(O,P);spin(P);time(5)','O=(0,0);P=on(O,3,0);circle(O,3);vector(O,P);spin(P);time(7)'],
 ['interactive','curve3(2*cos(t),2*sin(t),t/4,0,6*pi).tube(.06)','curve3(2*cos(t),2*sin(t),t/4,0,8*pi).tube(.06)']
]
const out=fs.mkdtempSync(path.resolve('output/150/closed-'))
for(const [mode,first,edit] of cases){
 assert.equal([...first].filter((c,i)=>edit[i]!==c).length,1)
 for(const [key,src] of Object.entries({first,edit})){
  const file=path.join(out,mode+'-'+key+'.svg')
  const result=run(process.execPath,['generate-cli.cjs','draw',src,file,mode],{cwd:pack,encoding:'utf8'})
  console.log(mode,key,result.status,result.stderr.trim())
  if(result.status){process.exitCode=1;continue}
  const svg=fs.readFileSync(file,'utf8')
  assert.equal(sdk.recoverRevision(sdk.shareRevision(require(file.slice(0,-4)+'.json'),svg)).manifest.source.input,src)
  if(mode==='static'){
   assert.deepEqual(sdk.sampleDrawing(src,0).observations.points.H,[3,0])
   assert.match(svg,/stroke-dasharray/)
  }
  if(mode==='interactive'){
   const [curve]=sdk.sampleDrawing(src,0).observations.geometry.objects
   const turns=key==='first'?3:4
   assert.equal(curve.tubeRadius,.06)
   assert.deepEqual(curve.u,[0,turns*2*Math.PI])
   assert.deepEqual(curve.coords,['2*cos(t)','2*sin(t)','t/4'])
   assert.match(svg,/<script/)
  }
  if(mode==='animated'){
   assert.match(svg,new RegExp('dur="'+(key==='first'?5:7)+'s"'))
   assert.ok(Math.abs(sdk.sampleDrawing(src,.25).observations.points.P[1]-3)<1e-8)
  }
 }
}
