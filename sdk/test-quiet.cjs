const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'./index.cjs')
const data=[
 'histogram();x("x","",0,3);bins(0,1,2,3);values(1,2,null)',
 'dots();x("x","",0,3);values(1,2,null)',
 'cdf();x("x","",0,3);values(1,2,null)',
 'scatter();x("x","",0,3);y("y","",0,3);row(1,2);row(2,1);fit("least-squares")',
 'paired();y("y","",0,3);row("A",1,2);row("B",2,null)',
 'box();x("x","",0,5);row("B",0,1,2,3,4)'
].map(row=>'data();'+row)
module.exports=data
if(require.main===module){
 for(const theme of ['light','dark']){
  const render=(input,format='static-svg')=>sdk.generateDiagram(input,{theme,format}).svg.split('<script')[0]
  const labels=s=>[...s.matchAll(/<text\b[^>]*>([^<]*)/g)].map(m=>m[1])
  for(const s of data){
   const text=labels(render(s))
   assert.ok(text.every(label=>['x','y','A','B'].includes(label)),text.join(', '))
   assert.ok(labels(render(s+';ticks()')).some(label=>label==='0'))
   assert.ok(labels(render(s+';details()')).length>text.length)
   assert.ok(labels(render(s+';title("Sample")')).includes('Sample'))
   assert.deepEqual(sdk.sampleDrawing(s,0).observations,sdk.sampleDrawing(s+';details()',0).observations)
  }
  for(const s of ['frenet(2*cos(t),2*sin(t),t,0,2*pi,0)','tangentPlane((x^2-y^2)/2,-2,2,-2,2,1,1,45,2)','field3(-y,x,0).grid(3)','model();F=plot(x^2,-1,1);show(F)','sphere(1)','cut(sphere(5),3).linked','space();cube(2)','fn(sin(x))','pendulum(65,1,.4,4,.04,9.81,1)','optics(1.5,1,25,60,1,mirror)','waves(1,1,odd(5))','complexMap(sqrt,1,0,1,pi,continuation)']){
   for(const format of ['static-svg','interactive-svg']){
    const svg=render(s,format)
    assert.deepEqual(labels(svg),[],s)
    assert.doesNotMatch(svg,/<foreignObject|role="button"/)
   }
  }
 }
 console.log('Six data families and twelve scientific constructions passed quiet defaults in both palettes')
}
