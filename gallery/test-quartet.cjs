const test=require('node:test')
const assert=require('node:assert/strict')
const studies=require('./quartet.cjs')
test('gallery sources reproduce the four reviewed SVGs',()=>{
  for(const {svg,source} of studies){
    const rebuilt=require('node:child_process').execFileSync(process.execPath,['-e',source],{encoding:'utf8'})
    assert.ok(svg===rebuilt)
  }
})
test('reflection stays continuous as transmission reaches grazing incidence',()=>{
  const {optics,tools}=require('./quartet.cjs')
  const scene=optics(tools()),critical=Math.asin(2/3)
  for(const i of [.25,critical-1e-8,critical,critical+1e-8,1.3]){
    scene.move('source',200-127*Math.sin(i),160-127*Math.cos(i))
    const svg=scene.draw()
    for(const id of ['reflected','transmitted']){
      const [,opacity,x,y]=svg.match(new RegExp('data-ray="'+id+'" opacity="([^"]+)"><path d="M200 160L([^ ]+) ([^"]+)"'))
      const angle=id==='reflected'?i:Math.asin(Math.min(1,1.5*Math.sin(i)))
      assert.ok(Math.abs((x-200)/127-Math.sin(angle))<1e-6)
      assert.ok(Math.abs((y-160)/127-(id==='reflected'?-1:1)*Math.cos(angle))<1e-6)
      if(id==='reflected')assert.ok(+opacity>0)
      else if(i>=critical-1e-8)assert.ok(+opacity<1e-6)
      else assert.ok(+opacity>0)
    }
  }
})
