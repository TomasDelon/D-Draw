const test=require('node:test')
const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const source=`scene(300,160,1)
n=choice(1,0,2)
onClick(n,(n+1)%3,"Siguiente")
 circle(90,80,30,#ffc078)
end()
circle(175+n*30,80,9,#9affcc)
observe(current,n)`
test('a bounded choice drives program queries and a portable button',()=>{
 const run=sdk.compileProgram(source)
 assert.deepEqual(run(0),{current:1})
 assert.deepEqual(run(0,{n:2}),{current:2})
 assert.throws(()=>run(0,{n:1.5}),/integer/)
 const svg=format=>sdk.generateDiagram(source,{format}).svg
 assert.match(svg('interactive-svg'),/role="button" aria-label="Siguiente"/)
 for(const format of ['static-svg','animated-svg'])assert.doesNotMatch(svg(format),/data-action|data-next|role="button"|<script/)
})
test('choices are inspectable and editable, and invalid actions fail at the source',()=>{
 const info=sdk.inspectDrawing(source,{details:true})
 assert.ok(info.objects.some(c=>c.id==='n'&&c.editable&&c.step===1))
 for(const wrong of ['onClick(n,5,"Bad")','onClick(n,1.3,"Bad")','onClick(ghost,0,"Bad")','onClick(n,0,"<tag>")']){
  assert.throws(()=>sdk.compileProgram(source.replace('onClick(n,(n+1)%3,"Siguiente")',wrong)),/Scene line 3/)
 }
})
test('named asset arguments support dependent defaults and explicit TeX labels',()=>{
 const src=`scene(300,180,1)
asset(gauge,P,length=45,offset=length/2,name="E")
 endPoint=P+point(length,offset)
 tex(name,endPoint,20,#ffffff)
end()
a=gauge(point(0,0))
b=gauge(name="x_1",length=20,P=a.endPoint)
observe(value,b.endPoint)`
 assert.deepEqual(sdk.compileProgram(src)(0).value,[65,32.5])
 for(const args of ['length=20','P=a.endPoint,1','a.endPoint,P=a.endPoint','a.endPoint,wrong=1']){
  assert.throws(()=>sdk.compileProgram(src.replace('name="x_1",length=20,P=a.endPoint',args)),/gauge/)
 }
})
test('function calls can omit interior defaults by naming later arguments',()=>{
 const program=`program()
energy(m,v=2,h=m+1)=m*(v^2/2+h)
observe(a,energy(3,h=5))
observe(b,energy(v=1,m=2))`
 assert.deepEqual(sdk.compileProgram(program)(),{a:21,b:7})
 assert.throws(()=>sdk.compileProgram(program.replace('h=5','m=5')),/repeated/)
 assert.throws(()=>sdk.compileProgram(program.replace('h=5','speed=5')),/speed/)
 assert.throws(()=>sdk.compileProgram(program.replace('3,h=5','m=3,5')),/positional/)
})
test('formatting preserves quoted separators, nested blocks and outputs',()=>{
 const dense='scene(300,160,1); // position\n n=choice(1,0,2);onClick(n,0,"Clear; state");each(i,3);circle(10+i,20,6,#abcdef);end();end();observe(result,n)'
 const pretty=sdk.formatScene(dense)
 assert.equal(pretty,sdk.formatScene(pretty))
 assert.match(pretty,/Clear; state"\)\n  each\(i,3\)\n    circle/)
 assert.equal(sdk.generateDiagram(dense,{format:'interactive-svg'}).svg,sdk.generateDiagram(pretty,{format:'interactive-svg'}).svg)
})
test('bounded column transforms keep numerical dependencies and enforce stable cardinality',()=>{
 const source=`program()
gain=input(2,1,5)
positive(x)=x>0
scale(x)=gain*x
add(s,x)=s+x
a=filter(list(1,-2,3),positive)
b=map(a,scale)
observe(values,b)
observe(total,reduce(b,10,add))
observe(empty,size(filter(list(-1,-2),positive)))`
 assert.deepEqual(sdk.compileProgram(source)(0,{gain:3}),{values:[3,9],total:22,empty:0})
 assert.throws(()=>sdk.compileProgram(source.replace('x>0','x>gain')),/constant predicate/)
})
test('a reusable asset receives a choice reference via its parameter',()=>{
 const scene=`scene(300,120,1)
asset(stepper,selection,P,c=#ffccaa)
 onClick(selection,1-selection,"Toggle")
  circle(P,24,c)
 end()
end()
n=choice(0,0,1)
stepper(selection=n,P=point(45,50))
observe(value,n)`
 assert.match(sdk.generateDiagram(scene,{format:'interactive-svg'}).svg,/data-action="0"/)
 assert.throws(()=>sdk.compileProgram(scene.replace('selection=n','selection=n+1')),/choice/)
 const edit=sdk.editDrawing(scene,{op:'set-input',target:'n',path:[0],value:1})
 assert.equal(sdk.compileProgram(edit)().value,1)
})
test('the editable source and action program reproduce across all SVG modes',()=>{
 for(const format of ['static-svg','animated-svg','interactive-svg']){
  const revision=sdk.createRevision(source,{format,theme:'dark'})
  assert.equal(sdk.rebuildRevision(revision.manifest).artifact,revision.artifact)
 }
})
test('temporary interaction signals start inactive and leave no hotspots in posters',()=>{
 const scene=`scene(300,120,1)
x=drag(80,40,200)
hot=onHover()
 held=onDrag()
  handle(x,x)
   circle(x,60,15,tint(#abcdef,#ffaa88,held))
  end()
 end()
 observe(highlight,hot+held)
end()`
 assert.deepEqual(sdk.compileProgram(scene)(),{highlight:0})
 const svg=format=>sdk.generateDiagram(scene,{format}).svg
 assert.match(svg('interactive-svg'),/data-hover=/)
 assert.doesNotMatch(svg('static-svg'),/data-hover|data-held/)
})
test('previously authored assets retain their names when new action syntax is added',()=>{
 const scene=`scene(300,120,1)
asset(onClick,P)
 circle(P,15,#abcdef)
end()
onClick(point(60,60))`
 assert.match(sdk.generateDiagram(scene,{format:'static-svg'}).svg,/<circle/)
})
test('button labels can be supplied by an asset caller and remain plain text',()=>{
 const source=`scene(300,120,1)
asset(cell,n,caption)
 onClick(n,1-n,caption)
  circle(100,60,15,#abcdef)
 end()
end()
selected=choice(0,0,1)
cell(selected,"IP")`
 const render=text=>sdk.generateDiagram(text,{format:'interactive-svg'}).svg
 assert.match(render(source),/aria-label="IP"/)
 assert.throws(()=>render(source.replace('"IP"','"<IP>"')),/plain button label/)
})
