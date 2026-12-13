// Compare selective construction updates to a fresh, uncached geometry pass.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {validateConstruction}=require('./validate-construction.cjs');
const M=require('./source/construction-model.js');
const normalize=({schemaVersion,kind,...data})=>validateConstruction(data);
const spec=normalize({
 id:'split-inputs',title:'Independent inputs and their common descendants',
 viewport:{x:[-5,5],y:[-5,5]},
 points:[
  {id:'O',type:'fixed',at:[0,0]},
  {id:'A',type:'free',initial:[2,0],domain:{type:'box',x:[1,3],y:[-1,1]}},
  {id:'B',type:'free',initial:[0,2],domain:{type:'box',x:[-1,1],y:[1,3]}},
  {id:'U',type:'midpoint',points:['A','O']},
  {id:'V',type:'affine',point:'U',matrix:[[0,-1],[1,0]]},
  {id:'W',type:'midpoint',points:['V','B']},
  {id:'H',type:'projection',point:'B',line:['O','A']},
  {id:'J',type:'inversion',point:'B',center:'O',radius:2}
 ],
 shapes:[
  {id:'u',type:'circle',center:'U',radius:1},
  {id:'ob',type:'line',points:['O','B']},
  {id:'oa',type:'segment',points:['O','A'],toggle:'group'},
  {id:'oj',type:'vector',points:['O','J']},
  {id:'tri',type:'polygon',points:['U','V','W']},
  {id:'square',type:'right-angle',points:['B','H','A']},
  {id:'ov',type:'line',points:['O','V'],showWhen:'group'},
  {id:'ring',type:'circle',center:'O',radius:2}
 ],
 readouts:[
  {kind:'x',point:'V',label:'vx',link:'V'},
  {kind:'y',point:'B',label:'by',link:'B'},
  {kind:'distance',points:['V','W'],label:'d',link:'tri'},
  {kind:'angle',points:['A','O','B'],label:'α',link:'oa'},
  {kind:'area',points:['U','V','W'],label:'S',link:'tri',signed:true},
  {kind:'dot',points:['O','A','O','B'],label:'D',link:'ob'},
  {kind:'distanceProduct',points:['O','B','J'],label:'p',link:'oj'}
 ]
});
const project=(n,p)=>(n.points??[n.center]).map(id=>p[id]);
let work;
const update=M.incremental(spec,project,counts=>work=counts);
const params=M.initial(spec);
const check=(patch,np,nq,ns)=>{
 Object.assign(params,patch);
 const expected=M.evaluate(spec,params),result=update(params);
 assert.deepEqual(work,{points:np,quantities:nq,shapes:ns});
 assert.deepEqual(result.points,expected);
 for(const n of spec.shapes)if(!n.showWhen||n.showWhen===params.reveal)
  assert.deepEqual(result.shapes[n.id],project(n,expected));
 for(const q of spec.readouts)assert.equal(result.quantities[q.id],M.quantity(q,expected));
 return result;
};
check({},8,7,7);
const first=check({reveal:'group'},0,0,1);
const changed=check({AX:2.4},5,5,5);
assert.equal(changed.points.J,first.points.J);
assert.equal(changed.shapes.oj,first.shapes.oj);
assert.notEqual(changed.points.W,first.points.W);
assert.equal(first.points.A[0],2);
assert.equal(changed,check({},0,0,0));
assert.throws(()=>update({...params,AX:1.9,BX:NaN}),/finite/);
assert.equal(changed,check({},0,0,0));
check({BX:0.3},4,6,4);
check({AX:2.1,BY:1.2},7,7,7);
check({reveal:'none'},0,0,0);
check({AY:-0.4},5,5,4);
check({reveal:'group'},0,0,1);
const other=M.incremental(spec,project);
assert.notEqual(other(params).points.A,update(params).points.A);
let reject=false;
const transactional=M.incremental(spec,(n,p)=>{if(reject)throw Error('shape error');return project(n,p)});
const prior=transactional(params);
reject=true;
assert.throws(()=>transactional({...params,AY:-0.8}),/shape error/);
assert.equal(transactional(params),prior);
console.log('Selective edit recomputed 5/8 points, 5/7 readouts and 5/8 shapes. Repeat recomputed 0/23.');

// Crossing position 32 must not alias an unrelated branch in a wide graph.
const wide=normalize({
 id:'wide',title:'Wide graph',viewport:{x:[-3,3],y:[-3,3]},
 points:[...Array.from({length:47},(_,i)=>({id:'P'+i,type:'free',initial:[0,1],
   domain:{type:'circle',center:[0,0],radius:1}})),{id:'M',type:'midpoint',points:['P14','P46']}],
 shapes:Array.from({length:64},(_,i)=>({id:'C'+i,type:'circle',center:'P'+(i%47),radius:0.5})),
 readouts:Array.from({length:8},(_,i)=>({kind:'x',point:'P'+(39+i),link:'M',label:'x'+i}))
});
const step=M.incremental(wide,project,counts=>work=counts);
const many=M.initial(wide),start=step(many);
const end=step({...many,P46X:1,P46Y:0});
assert.deepEqual(work,{points:2,quantities:1,shapes:1});
assert.equal(start.points.P14,end.points.P14);
assert.deepEqual(end.points.M,[0.5,0.5]);
assert.equal(end.quantities['quantity-7'],1);
console.log('Wide graph edit recomputed 2/48 points, 1/8 readouts and 1/64 shapes.');

// Use the real scene builder in both cases. Bypass caching entirely in the
// reference case, including when geometry is first shown after a hidden edit.
const sources=['study-core.js','construction-model.js','coordinates.js','construction.js']
 .map(file=>fs.readFileSync(path.join(__dirname,'source',file),'utf8')).join('\n;\n');
const harness=vm.runInNewContext(sources+`
 function register(spec,uncached){
  let demo;
  const previous=constructionMath.incremental;
  if(uncached)constructionMath.incremental=(spec,project)=>params=>{
   const points=constructionMath.evaluate(spec,params);
   return {points,
    quantities:Object.fromEntries(spec.readouts.map(q=>[q.id,constructionMath.quantity(q,points)])),
    shapes:Object.fromEntries(spec.shapes.map(n=>[n.id,project(n,points)]))};
  };
  receiver=d=>demo=d;
  try{registerConstruction(spec,{})}finally{constructionMath.incremental=previous}
  return (params,theme,zoom)=>{
   Object.assign(colors,theme==='dark'?darkColors:lightColors);
   demo.validate(params);
   return [captureStudy(demo,params,zoom),demo.observe(params)];
  };
 }
 let receiver;
 function add(demo){receiver(demo)}
 register`);
let frames=0;
function compare(s,changes){
 const warm=harness(s,false),cold=harness(s,true),params=M.initial(s);
 for(const [i,change] of changes.entries()){
  Object.assign(params,change);
  const args=[params,i%2?'light':'dark',[1,1.5,2][i%3]];
  const a=warm(...args),b=cold(...args);
  assert.deepEqual(a,b,s.id+' frame '+i);
  frames++;
 }
}
compare(spec,Array.from({length:100},(_,i)=>({
 ...(i%2?{AX:2+Math.cos(i),AY:Math.sin(i)}:{BX:Math.cos(i),BY:2+Math.sin(i)}),
 reveal:i%3?'none':'group'
})));
for(const [file,edits] of [
 ['./examples/construction-altitudes.json',i=>({CX:2+Math.sin(i),CY:2.2+0.8*Math.cos(i),reveal:['none','AB','BC','CA'][i%4]})],
 ['./examples/construction-inversion.json',i=>({PX:2*Math.cos(i),PY:2*Math.sin(i)})],
 ['./examples/construction-affine.json',i=>({UX:Math.cos(i),UY:Math.sin(i)})],
 ['./benchmarks/varignon/spec.json',i=>({DX:-2+0.5*Math.cos(i),DY:1.3+0.5*Math.sin(i)})]
]){
 const s=normalize(require(file)),seq=Array.from({length:30},(_,i)=>edits(i));
 compare(s,[...seq,...seq.slice().reverse(),...s.presets.map(p=>p[1]),M.initial(s)]);
}
console.log('PASS '+frames+' warm vs cold frames, including projected shapes, palette changes, zoom, reveal and undo trajectories.');
