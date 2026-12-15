// Read-only capability probes. Record failures as evidence without freezing them as expected behavior.
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const examples=require('../sdk/examples/verification/networks.json')
const report={examples:{},layouts:{},probes:{}}
function attempt(fn){
 try{return fn()}catch(error){return {error:error.code||error.name,message:error.message.slice(0,200)}}
}
for(const [id,source] of Object.entries(examples)){
 const r=sdk.createRevision(source,{format:'static-svg'})
 const svg=r.artifact
 const width=Number(svg.match(/viewBox="0 0 ([\d.]+)/)[1])
 const fonts=[...svg.matchAll(/font-size="([\d.]+)"/g)].map(m=>Number(m[1]))
 report.examples[id]={
  recovered:sdk.recoverRevision(sdk.shareRevision(r.manifest,svg)).manifest.source.input===source,
  inspect:attempt(()=>sdk.inspectDrawing(source).family),
  minNominalFontAt365:fonts.length?+(365*Math.min(...fonts)/width).toFixed(2):null,
  warnings:sdk.auditDrawing(source).warnings.map(w=>w.code)
 }
}
for(const layout of ['right','down','circle']){
 const input='graph();layout('+layout+');layer('+Array.from({length:64},(_,i)=>'N'+i).join(',')+')'
 report.layouts[layout]=attempt(()=>{
  const {svg,observations:{nodes}}=sdk.sampleDrawing(input,0)
  const distances=nodes.flatMap((p,i)=>nodes.slice(i+1).map(q=>Math.hypot(p.at[0]-q.at[0],p.at[1]-q.at[1])))
  const radius=Number(svg.match(/<circle [^>]*? r="([\d.]+)"/)?.[1])
  return {diameter:2*radius,minimumSpacing:+Math.min(...distances).toFixed(3),viewBox:svg.match(/viewBox="([^"]+)"/)[1]}
 })
}
for(const [id,source] of Object.entries({
 unknownAtom:'molecule();Xx(0,0);H(1,0);bond(Xx,H,3)',
 shortBond:'molecule();C1(0,0);C2(1,0);C3(40,0);bond(C1,C2);bond(C2,C3)',
 parallelParts:'circuit();A(0,0);B(2,0);source(A,B,9);resistor(A,B,1000)',
 linkedProbe:examples.Divider+';F=plot(x^2,-1,1);show(F)',
 extraVector:examples.Truss+';V=vector(A,C);show(V)'
})){
 report.probes[id]={source,...attempt(()=>{
  const {svg,observations:o}=sdk.sampleDrawing(source,1)
  return {rendered:true,warnings:sdk.auditDrawing(source).warnings.map(w=>w.code),current:o.components?.[1].current,
   paths:id==='parallelParts'?[...svg.matchAll(/<path d="([^"]+)"/g)].map(m=>m[1]):undefined}
 })}
}
console.log(JSON.stringify(report,null,2))
