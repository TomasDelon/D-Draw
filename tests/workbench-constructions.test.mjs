import {test} from 'node:test';
import assert from 'node:assert/strict';
import {presets} from '../engine/studio/construction-presets.mjs';
import {parse,compile,derivative,isosurface,parametricSurface,meshSection,integrateFlow,sublevel,contours,circleIntersections,graphLayout,buildConstruction} from '../engine/studio/constructions.mjs';
const approx=(a,b,eps=1e-8)=>assert.ok(Math.abs(a-b)<eps,a+' ≠ '+b);
const source=(objects,extra={})=>({title:'test',panels:[{bounds:[-2,2,-2,2],objects}],...extra});
test('parser uses mathematical precedence; variables resolve and unsafe expressions are rejected',()=>{
  const calc=s=>compile(parse(s))({x:2});
  assert.equal(calc('-x^2+2^3^2'),508);
  approx(calc('2^-2'),.25);
  assert.throws(()=>calc('globalThis.alert(1)'));
  assert.throws(()=>calc('2x'));
  assert.throws(()=>calc('bad'));
});
test('symbolic differentiator respects constants, the power rule, and the chain rule',()=>{
  for(const [s,x,expected] of [['sin(x^2)',.3,.6*Math.cos(.09)],['x^3',-2,12],['x^a',-2,12],['exp(x)/(x+1)',.5,Math.exp(.5)*.5/2.25]]){
    approx(compile(derivative(parse(s)))({x,a:3}),expected);
  }
  assert.ok(Number.isNaN(compile(derivative(parse('abs(x)')))({x:0})));
});
test('implicit level set matches a unit circle',()=>{
  const [segments]=contours((x,y)=>x*x+y*y,[-1.2,1.2,-1.2,1.2],[1],35);
  assert.ok(segments.length>100);for(const seg of segments)for(const [x,y] of seg)approx(Math.hypot(x,y),1,.002);
});
test('marching tetrahedra builds an outward oriented closed sphere',()=>{
  const {positions,indices}=isosurface((x,y,z)=>x*x+y*y+z*z,[-1.2,1.2,-1.2,1.2,-1.2,1.2],1,12);
  assert.ok(indices.length>500);const edges=new Map();
  for(let i=0;i<indices.length;i+=3){
    const ids=indices.slice(i,i+3),ps=ids.map(id=>positions.slice(3*id,3*id+3)),[a,b,c]=ps;
    const ab=b.map((v,j)=>v-a[j]),ac=c.map((v,j)=>v-a[j]);
    const n=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];
    assert.ok(n.reduce((r,v,j)=>r+v*a[j],0)>0);
    for(let k=0;k<3;k++){const edge=ids[k]<ids[(k+1)%3]?[ids[k],ids[(k+1)%3]]:[ids[(k+1)%3],ids[k]];const key=edge.join(' ');edges.set(key,1+(edges.get(key)||0));}
  }
  assert.ok([...edges.values()].every(n=>n===2));
});
test('section of a parameterized plane and integration of a rotating field',()=>{
  const mesh=parametricSurface((u,v)=>[u,v,u],[-1,1],[-1,1],9,9);
  const cut=meshSection(mesh,.32);assert.ok(cut.length>8);
  for(const p of cut.flat()){approx(p[0],.32);approx(p[2],.32);}
  const orbit=integrateFlow((x,y)=>[-y,x],[1,0],2*Math.PI/128,128,[-1.1,1.1,-1.1,1.1]);
  assert.equal(orbit.length,129);approx(orbit.at(-1)[0],1,.00001);approx(orbit.at(-1)[1],0,.00001);
});
test('inequality region approximately reproduces the area of a half disk',()=>{
  const polygons=sublevel((x,y)=>Math.max(x*x+y*y-1,-y),[-1.2,1.2,-1.2,1.2],40);
  const area=polygons.reduce((sum,poly)=>sum+Math.abs(poly.reduce((s,[x,y],i)=>{const [xx,yy]=poly[(i+1)%poly.length];return s+x*yy-y*xx;},0))/2,0);
  approx(area,Math.PI/2,.008);
});
test('disk contact handles transverse, tangent and disjoint boundaries',()=>{
  assert.equal(circleIntersections([0,0],1,[1,0],1).length,2);
  assert.deepEqual(circleIntersections([0,0],1,[2,0],1),[[1,0]]);
  assert.equal(circleIntersections([0,0],1,[3,0],1).length,0);
});
test('graph layout respects tree order, detects cycles, and layers reachable states',()=>{
  const tree=graphLayout(['r','a','b'],[['r','a'],['r','b']],'tree');
  assert.ok(tree.get('a')[0]<tree.get('b')[0]); assert.ok(tree.get('r')[1]>tree.get('a')[1]);
  assert.throws(()=>graphLayout(['r','a'],[['r','a'],['a','r']],'tree'));
  const dfa=graphLayout(['q0','q1'],[['q0','q0'],['q0','q1'],['q1','q0']],'layered');
  assert.ok(dfa.get('q0')[0]<dfa.get('q1')[0]);
});
test('every curated construction renders in both palettes and at parameter extrema',()=>{
  for(const spec of presets){
    for(const state of ['default','min','max']){
      const values=Object.fromEntries(Object.entries(spec.params).map(([k,v])=>[k,state==='default'?v.value:v[state]]));
      const r=buildConstruction(spec,values,{width:state==='min'?360:740,theme:state==='max'?'light':'dark'});
      assert.equal(r.diagnostics.filter(d=>d.level==='error').length,0,spec.id+JSON.stringify(r.diagnostics));
      assert.ok(r.svg.includes('data-object='),spec.id);assert.ok(!/NaN|Infinity/.test(r.svg),spec.id);
    }
  }
});
test('diagnostics report unresolved references; focus dims others, debug displays label anchors',()=>{
  const spec=source([{type:'point',id:'A',at:[0,0],label:'A',tex:'A'},{type:'point',id:'B',at:[1,1]},{type:'segment',a:'A',b:'missing'}]);
  const r=buildConstruction(spec,{}, {highlight:'A',debug:true});
  assert.ok(r.diagnostics.some(d=>d.message.includes('missing')));
  assert.ok(r.svg.includes('data-tex="A"')&&r.svg.includes('opacity:.19')&&r.svg.includes('data-debug='));
});
test('linked points support line intersection and orthogonal projection, and holes split a curve',()=>{
  const spec=source([{type:'lineIntersection',id:'O',a:[-1,0],b:[1,0],c:[0,-1],d:[0,1]},
    {type:'projection',id:'F',a:[0,0],b:[1,0],point:[.7,1]},
    {type:'segment',id:'join',a:'O',b:'F'}, {type:'function',expr:'1/x',breaks:[0],id:'curve'}]);
  const r=buildConstruction(spec);assert.ok(!r.diagnostics.some(d=>d.level==='error'));
  assert.equal((r.svg.match(/<g data-object="curve"/g)||[]).length,2);
});
test('one named function drives curve, tangent, derivative and selected slope',()=>{
  const s=structuredClone(presets.find(p=>p.id==='derivative'));
  s.functions.f='x^2';
  const r=buildConstruction(s,{a:.75},{width:740,height:320});
  assert.ok(!r.diagnostics.some(d=>d.level==='error'));
  const [,rawX,rawY]=r.svg.match(/<g data-object="slope"[^>]*><circle cx="([^"]+)" cy="([^"]+)"/);
  // Panel 2 has x bounds [-2.2,2.2] and y bounds [-2.4,4.1], equal coordinate scale.
  const scale=(320-29-62)/6.5;
  approx(Number(rawX),555+.75*scale,.012);
  approx(Number(rawY),29+(320-29)/2-(1.5-.85)*scale,.012);
  assert.ok(r.diagnostics.some(d=>d.message==='Symbolic derivative: (2 * x)'));
});
