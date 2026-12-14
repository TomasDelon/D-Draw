const {expandDrawing,expandDefinitions,parseStatement}=require('./drawing.cjs');
const {solve}=require('./section.cjs');
const {validateConstruction}=require('./validate-construction.cjs');
const math=require('./source/construction-model.js');
const {clone,sha}=require('./json-data.cjs');
const {recoverRevision,verifyRevision,reviseRevision,rebuildRevision}=require('./revision.cjs');

const name=/^[A-Za-z][A-Za-z0-9_]{0,29}$/;
const relations={foot:3,mid:2,median:3,altitude:3};
const span=(text,start)=>({text:text.trim(),start:start+text.length-text.trimStart().length,end:start+text.trimEnd().length});
function fail(code,message){
 throw Object.assign(new Error(message),{code});
}
function statements(source,comments){
 return Array.from(source.matchAll(comments?/#[^\r\n]*|[^;#\r\n]+/g:/[^;\n]+/g),
  match=>span(match[0],match.index)).filter(part=>part.text&&(!comments||!part.text.startsWith('#')));
}
function declaration(part){
 if(!part.text.includes('='))return;
 const {id,op,args}=parseStatement(part.text);
 if(!id)return;
 return {id,op,args,suffix:part.text.slice(part.text.lastIndexOf(')')+1),part};
}
function model(input){
 if(typeof input!=='string')fail('INTENT_INPUT','Expected drawing source text');
 try{
  const {spec}=expandDrawing(input);
  if(spec.kind==='section'&&spec.solid.kind==='sphere')return {spec,family:'sphere-section'};
  if(spec.kind==='construction'){
   const {kind,...data}=spec;
   const geometry=validateConstruction(data,null,true,true);
   const declarations=new Map(statements(expandDefinitions(input),true).map(declaration).filter(Boolean).map(d=>[d.id,d]));
   return {spec:geometry,declarations,family:'construction'};
  }
 }catch(error){
  fail('INTENT_INVALID_SOURCE',error.message.slice(0,240));
 }
 fail('INTENT_UNSUPPORTED','Use a linked-section grammar sphere cut or a planar construction');
}
function sphereObjects(spec){
 const section=solve(spec,spec.h);
 const branch=spec.h===0?'undetermined':spec.h<0?'negative':'positive';
 return [
  {id:'sphere',role:'solid',kind:'sphere',center:[0,0,0],radius:spec.solid.R,parents:[]},
  {id:'plane',role:'cutting-plane',kind:'plane',normal:spec.normal,parents:[],
   editable:{signedDistance:{value:spec.h,interval:[spec.lo,spec.hi],interactive:true},relationship:'plane'}},
  {id:'foot',role:'perpendicular-foot',kind:'point',world:section.center,parents:['sphere','plane'],
   visible:Boolean(spec.radius),fixedReason:'Orthogonal projection of the sphere center onto the plane'},
  {id:'rim',role:'section-rim',kind:section.type,world:section.rim??null,radius:section.radius??null,
   parents:['sphere','plane'],...(spec.inverse?{inverse:{branch,active:branch!=='undetermined'&&section.type==='circle'}}:{}),
   fixedReason:'Intersection determined by the sphere and plane'}
 ];
}
function constructionObjects(spec,declarations){
 const world=math.evaluate(spec,math.initial(spec));
 const points=spec.points.filter(p=>declarations.has(p.id));
 const namedPoints=new Set(points.map(p=>p.id));
 return [...points.map(p=>{
  const {op,args}=declarations.get(p.id);
  // Source retains dependencies when the compiler folds constant constructions or introduces helper points.
  const leaves=values=>values.flatMap(arg=>typeof arg==='string'?arg:leaves(arg.args));
  const parents=[...new Set(leaves(op==='median'?args.slice(1):args).filter(arg=>namedPoints.has(arg)))];
  return {id:p.id,role:op==='foot'||op==='altitude'?'perpendicular-foot':op==='mid'||op==='median'?'midpoint':'point',
   kind:'point',relationship:op,parents,world:world[p.id],bounds:p.bounds,visible:p.visible,
   ...(op==='slide'?{editable:{fraction:{value:Number(args[2]??.5),interval:args.length===5?args.slice(3).map(Number):[0,1],interactive:p.visible},
    ...(p.domain?{initial:{value:p.initial,domain:p.domain,interactive:p.visible}}:{})}}:p.domain?{editable:{initial:{value:p.initial,domain:p.domain,interactive:true}}}:
    {fixedReason:parents.length?'Determined by its parent points':'Fixed coordinates in source'}),
   ...(p.draggable?{inverse:{active:true}}:{})};
 }),...spec.shapes.filter(shape=>declarations.has(shape.id)).map(shape=>({
  id:shape.id,role:shape.type,kind:shape.type,parents:shape.points??[shape.center,shape.point].filter(Boolean)
 }))];
}
function select(objects,target){
 const exact=objects.find(object=>object.id===target);
 if(exact)return exact;
 const matches=objects.filter(object=>object.role===target);
 if(matches.length!==1)fail(matches.length?'INTENT_AMBIGUOUS':'INTENT_UNKNOWN_TARGET',
  matches.length?'Target matches several objects. Use an unambiguous object ID.':'Unknown object target');
 return matches[0];
}
function inspectDrawing(input,{target}={}){
 const {spec,family,declarations}=model(input);
 const objects=family==='sphere-section'?sphereObjects(spec):constructionObjects(spec,declarations);
 const warnings=[...(spec.warnings??[])];
 if(family==='sphere-section'){
  if(objects[3].kind==='empty')warnings.push('SECTION_EMPTY');
  else if(objects[3].kind==='point')warnings.push('SECTION_TANGENT');
  if(objects[3].inverse?.branch==='undetermined')warnings.push('INVERSE_BRANCH_UNDETERMINED');
 }
 const result={family,sourceHash:sha(input),warnings};
 if(target===undefined)return {...result,objects:objects.map(({id,role,kind})=>({id,role,kind}))};
 const object=select(objects,target);
 return {...result,object,parents:object.parents.map(id=>objects.find(parent=>parent.id===id)).filter(Boolean)};
}
function splice(source,part,replacement){
 return source.slice(0,part.start)+replacement+source.slice(part.end);
}
function decimal(value){
 if(!Number.isFinite(value)||Math.abs(value)>1000)fail('INTENT_EDIT','Plane coefficients must be finite numbers within ±1000');
 const [digits,exponent]=String(Math.abs(value)).split('e-');
 return (value<0?'-':'')+(exponent?'0.'+'0'.repeat(+exponent-1)+digits.replace('.',''):digits);
}
function editSphere(input,edit){
 const part=statements(input,false).at(-1);
 if(edit.op==='show-foot'){
  if(edit.target!=='foot'&&edit.target!=='perpendicular-foot')fail('INTENT_UNKNOWN_TARGET','Use the perpendicular-foot target');
  if(typeof edit.visible!=='boolean')fail('INTENT_EDIT','Expected a boolean visible field');
  const next=edit.visible?(/\.radius\b/.test(part.text)?part.text:part.text.replace(/(\.loop)?$/,'.radius$1')):part.text.replace(/\.radius\b/,'');
  return splice(input,part,next);
 }
 if(edit.op!=='replace-plane')fail('INTENT_EDIT','Use replace-plane or show-foot for a sphere section');
 if(edit.target!=='plane'&&edit.target!=='cutting-plane')fail('INTENT_UNKNOWN_TARGET','Use the cutting-plane target');
 if(!Array.isArray(edit.coefficients)||edit.coefficients.length!==4)fail('INTENT_EDIT','Expected four plane coefficients');
 // The SDK has validated the statement. Locate the second operand without rewriting declarations or modifiers.
 const cut=/^(cut\(\s*[A-Za-z]\w*(?:\([^()]*\))?\s*,\s*)(.*?)(\)(?:\.[\s\S]*)?)$/.exec(part.text);
 const [,prefix,,suffix]=cut;
 return splice(input,part,prefix+'plane('+edit.coefficients.map(decimal).join(',')+')'+suffix);
}
function editConstruction(input,edit,spec,declarations){
 if(edit.op==='set-fraction'){
  const object=select(constructionObjects(spec,declarations),edit.target);
  if(object.relationship!=='slide')fail('INTENT_EDIT','Expected an authored slide point');
  const {value,interval:[lo,hi]}=object.editable.fraction;
  if(!Number.isFinite(edit.value)||edit.value<lo||edit.value>hi)fail('INTENT_EDIT','Fraction outside slide bounds');
  if(value===edit.value)return input;
  const {part,args}=declarations.get(object.id);
  const end=part.text.indexOf(')');
  const text=part.text.slice(0,end);
  const next=args.length===2?text+','+decimal(edit.value):
   text.replace(/^(.*?\([^,]+,[^,]+,\s*)[^,\s]+/,(_,prefix)=>prefix+decimal(edit.value));
  return splice(input,part,next+part.text.slice(end));
 }
 if(!Object.hasOwn(relations,edit.relationship)||!Array.isArray(edit.parents)||
    edit.parents.length!==relations[edit.relationship]||!edit.parents.every(id=>typeof id==='string'&&name.test(id)))
  fail('INTENT_EDIT','Use mid with two point IDs or foot, median or altitude with three');
 const relationship=edit.relationship+'('+edit.parents.join(',')+')';
 if(edit.op==='add-point'){
  if(typeof edit.id!=='string'||!name.test(edit.id))fail('INTENT_EDIT','Expected a new point ID');
  if(declarations.has(edit.id))fail('INTENT_CONFLICT','The point ID is already in use');
  const newline=input.includes('\r\n')?'\r\n':'\n';
  return input+(input.endsWith('\n')?'':newline)+edit.id+'='+relationship+newline;
 }
 if(edit.op!=='replace-relationship')fail('INTENT_EDIT','Use add-point or replace-relationship for a planar construction');
 const object=select(constructionObjects(spec,declarations),edit.target);
 const d=declarations.get(object.id);
 if(object.kind!=='point'||!Object.hasOwn(relations,d.op))
  fail('INTENT_EDIT','The target must be an authored foot, midpoint, median or altitude');
 const start=d.part.text.indexOf(d.op,d.part.text.indexOf('=')+1);
 return splice(input,d.part,d.part.text.slice(0,start)+relationship+d.suffix);
}
function editDrawing(input,edit){
 edit=clone(edit);
 if(!edit||Array.isArray(edit)||typeof edit!=='object')fail('INTENT_EDIT','Expected a JSON edit object');
 const {family,spec,declarations}=model(input);
 if(family==='construction'&&['replace-relationship','set-fraction'].includes(edit.op)&&expandDefinitions(input)!==input)
  fail('INTENT_EDIT','Edit the definition or its use arguments directly to preserve instance bindings');
 if(edit.sourceHash!==undefined&&edit.sourceHash!==sha(input))fail('INTENT_STALE','Source changed since inspection');
 const next=family==='sphere-section'?editSphere(input,edit):editConstruction(input,edit,spec,declarations);
 if(next===input)fail('INTENT_NO_CHANGE','Edit leaves the source unchanged');
 model(next);
 return next;
}
function reviseDrawing(previous,edit,expectedRevisionId){
 const manifest=typeof previous==='string'?recoverRevision(previous).manifest:previous;
 verifyRevision(manifest);
 if(manifest.revisionId!==expectedRevisionId)fail('INTENT_STALE','Revision changed since inspection');
 const value=editDrawing(manifest.source.input,edit);
 return reviseRevision(manifest,[{op:'replace',path:'/input',value}]);
}
function undoDrawing(current,parent){
 verifyRevision(current);
 verifyRevision(parent);
 if(current.parentRevisionId!==parent.revisionId)fail('INTENT_CONFLICT','Undo requires the matching immediate parent revision');
 return rebuildRevision(parent);
}
module.exports={inspectDrawing,editDrawing,reviseDrawing,undoDrawing};
