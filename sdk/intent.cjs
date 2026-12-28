const {expandDrawing,expandDefinitions,parseStatement}=require('./drawing.cjs');
const {solve}=require('./section.cjs');
const {validateConstruction}=require('./validate-construction.cjs');
const math=require('./source/construction-model.js');
const {clone,sha}=require('./json-data.cjs');
const {recoverRevision,verifyRevision,reviseRevision,rebuildRevision}=require('./revision.cjs');

const network=require('./intent-network.cjs');
const numeric=require('./intent-inputs.cjs');
const name=/^[A-Za-z][A-Za-z0-9_]{0,29}$/;
const relations={foot:3,mid:2,median:3,altitude:3};
const span=(text,start)=>({text:text.trim(),start:start+text.length-text.trimStart().length,end:start+text.trimEnd().length});
function fail(code,message){
 throw Object.assign(new Error(message),{code});
}
function statements(source,comments){
 if(comments)return require('./authored-statements.cjs')(source);
 return Array.from(source.matchAll(/[^;\n]+/g),match=>span(match[0],match.index)).filter(part=>part.text);
}
function declaration(part){
 if(!part.text.includes('='))return;
 const {id,op,args}=parseStatement(part.text);
 if(!id)return;
 return {id,op,args,suffix:part.text.slice(part.text.lastIndexOf(')')+1),part};
}
function modelObjects(input,spec){
 const declarations=new Map()
 // Preserve offsets while ignoring continuation newlines within a model call.
 const joined=input.replace(/([,(])[ \t]*\r?\n\s*|\r?\n[ \t]*(?=\))/g,m=>m.replace(/[\r\n]/g,' '))
 for(const part of statements(joined,false)){
  const match=/^(\w+)\s*=\s*(\w+)\((.*)\)$/.exec(part.text)
  if(!match)continue
  const [,id,kind,args]=match
  const parents=[...new Set([...part.text.matchAll(/[A-Za-z_]\w*/g)].filter(m=>m.index>0&&declarations.has(m[0])&&part.text[m.index+m[0].length]!=='('&&!require('./model-values.cjs').isLabel(part.text,m.index)).map(m=>m[0]))]
  const object={id,role:kind,kind,parents,editable:['drag','steps','choice','parameter','time'].includes(kind)||spec.grid?.names.includes(id)===true||id===spec.handle||!!spec.controls?.names.includes(id)||!!spec.objects[id]?.graph,
   visible:spec.layers.some(l=>l.name===id),material:spec.paint?.[id],args:require('./lab-api.cjs')().args(args)}
  declarations.set(id,{part:{...part,text:input.slice(part.start,part.end)},object})
 }
 return declarations
}
function editModel(input,edit,declarations){
 const item=declarations.get(edit.target)
 if(!item)fail('INTENT_UNKNOWN_TARGET','Name an existing model object')
 const {part}=item
 if(edit.op==='set-argument'){
  const pos=argumentSpans(part.text,part.text.indexOf('(')+1,part.text.length-1)
  if(!Number.isInteger(edit.index)||!pos[edit.index])fail('INTENT_EDIT','Expected an argument index starting at zero')
  const [a,b]=pos[edit.index],value=typeof edit.value==='number'?decimal(edit.value):edit.value
  if(typeof value!=='string'||!value||/[;\r\n]/.test(value)||require('./lab-api.cjs')().args(value).length!==1)fail('INTENT_EDIT','Expected one expression')
  return splice(input,part,part.text.slice(0,a)+value+part.text.slice(b))
 }
 if(edit.op==='hide'||edit.op==='show'){
  const view=statements(input,false).filter(p=>/^(show|panel)\(/.test(p.text))[edit.panel??0]
  if(!view)fail('INTENT_EDIT','Unknown view')
  const open=view.text.indexOf('(')+1
  const ids=require('./lab-api.cjs')().args(view.text.slice(open,-1))
  const next=edit.op==='hide'?ids.filter(id=>id!==edit.target):[...new Set([...ids,edit.target])]
  if(!next.length)fail('INTENT_EDIT','A view needs at least one object')
  return splice(input,view,view.text.slice(0,open)+next.join(',')+')')
 }
 fail('INTENT_EDIT','Use set-argument, hide or show')
}
function model(input){
 if(typeof input!=='string')fail('INTENT_INPUT','Expected drawing source text');
 try{
  if(/^\s*(?:program|scene)\(/.test(input))return require('./intent-scene.cjs').inspect(input)
  const drawing=expandDrawing(input),{spec}=drawing;
  if(['projection','curve','lab','equation'].includes(spec.kind))
   return {spec,family:spec.kind,...require('./intent-study.cjs')(drawing)}
  if(spec.kind==='space')return {spec,family:'space',...require('./intent-space.cjs').space(input,spec,parseStatement)};
  if(spec.kind==='graph'||spec.kind==='schematic')return {spec,family:spec.kind};
  if(spec.kind==='model')return {spec,family:'model',declarations:modelObjects(input,spec)}
  if(spec.kind==='section'&&spec.solid.kind==='sphere')return {spec,family:'sphere-section'};
  if(spec.kind==='section'){
   const cut=solve(spec,spec.h)
   const objects=[
    {id:'solid',role:'solid',kind:spec.solid.kind,parents:[],geometry:spec.solid},
    {id:'plane',role:'cutting-plane',kind:'plane',normal:spec.normal,offset:spec.h,parents:[]},
    {id:'rim',role:'section-rim',kind:cut.type,parents:['solid','plane'],geometry:cut}
   ]
   return {spec,family:'section',objects,motion:require('./intent-space.cjs').section(spec,objects)}
  }
  if(spec.kind==='construction'){
   const {kind,...data}=spec;
   const geometry=validateConstruction(data,null,true,true);
   const declarations=new Map(statements(expandDefinitions(input),true).map(declaration).filter(Boolean).map(d=>[d.id,d]));
   return {spec:geometry,declarations,family:'construction',drawing};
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
function authoredParents(args,namedPoints){
 const leaves=values=>values.flatMap(arg=>typeof arg==='string'?[arg]:leaves(arg.args));
 return [...new Set(leaves(args).filter(arg=>namedPoints.has(arg)))];
}
function constructionObjects(spec,declarations){
 const world=math.evaluate(spec,math.initial(spec));
 const points=spec.points.filter(p=>declarations.has(p.id));
 const namedPoints=new Set(points.map(p=>p.id));
 return [...points.map(p=>{
  const {op,args}=declarations.get(p.id);
  // Source retains dependencies when the compiler folds constant constructions or introduces helper points.
  const parents=authoredParents(op==='median'?args.slice(1):args,namedPoints);
  return {id:p.id,role:op==='foot'||op==='altitude'?'perpendicular-foot':op==='mid'||op==='median'?'midpoint':'point',
   kind:'point',relationship:op,parents,world:world[p.id],bounds:p.bounds,visible:p.visible,
   ...(op==='slide'?{editable:{fraction:{value:Number(args[2]??.5),interval:args.length===5?args.slice(3).map(Number):[0,1],interactive:p.visible},
    ...(p.domain?{initial:{value:p.initial,domain:p.domain,interactive:p.visible}}:{})}}:p.domain?{editable:{initial:{value:p.initial,domain:p.domain,interactive:true}}}:
    {fixedReason:parents.length?'Determined by its parent points':'Fixed coordinates in source'}),
   ...(p.draggable?{inverse:{active:true}}:{})};
 }),...[...declarations.values()].filter(d=>!namedPoints.has(d.id)&&['segment','line','vector','circle','polygon','triangle','right'].includes(d.op)).map(d=>({
  id:d.id,role:d.op,kind:d.op,parents:authoredParents(d.args,namedPoints)
 }))];
}
function select(objects,target){
 const exact=objects.find(object=>object.id===target)||objects.find(object=>object.ordinal&&object.ordinal===target);
 if(exact)return exact;
 const matches=objects.filter(object=>object.role===target);
 if(matches.length!==1)fail(matches.length?'INTENT_AMBIGUOUS':'INTENT_UNKNOWN_TARGET',
  matches.length?'Target matches several objects. Use an unambiguous object ID.':'Unknown object target');
 return matches[0];
}
function inspectDrawing(input,{target,details=false}={}){
 const {spec,family,declarations,drawing,objects:adapted,motion}=model(input);
 const objects=adapted??((family==='graph'||family==='schematic')?network.objects(input,spec).map(network.clean):family==='model'?[...declarations.values()].map(d=>d.object):family==='sphere-section'?sphereObjects(spec):constructionObjects(spec,declarations));
 const warnings=[...(spec.warnings??[])];
 if(family==='sphere-section'){
  if(objects[3].kind==='empty')warnings.push('SECTION_EMPTY');
  else if(objects[3].kind==='point')warnings.push('SECTION_TANGENT');
  if(objects[3].inverse?.branch==='undetermined')warnings.push('INVERSE_BRANCH_UNDETERMINED');
 }
 const result={family,sourceHash:sha(input),warnings};
 if(details||drawing?.locked){
  const controls=motion??(family==='sphere-section'?require('./intent-space.cjs').section(spec,objects):require('./intent-motion.cjs')(spec,family,objects,declarations,drawing))
  if(details){
   result.motion=controls
   const inputs=numeric.inputs(input,family,argumentSpans)
   if(inputs)result.inputs=inputs
  }
 }
 if(target===undefined)return {...result,objects:details?objects:objects.map(({id,role,kind})=>({id,role,kind}))};
 const object=select(objects,target);
 return {...result,object,parents:object.parents.map(id=>objects.find(parent=>parent.id===id)).filter(Boolean)};
}
function splice(source,part,replacement){
 return source.slice(0,part.start)+replacement+source.slice(part.end);
}
function decimal(value){
 if(!Number.isFinite(value)||Math.abs(value)>1000)fail('INTENT_EDIT','Expected a finite number within ±1000');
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
function argumentSpans(text,start,end,keepEmpty=false){
 const spans=[]; let depth=0,bracket=0,begin=start;
 for(let i=start;i<=end;i++){
  const c=text[i];
  if(i===end||(c===','&&!depth&&!bracket)){
   let a=begin,b=i; while(/\s/.test(text[a]??''))a++; while(b>a&&/\s/.test(text[b-1]))b--;
   if(a<b||keepEmpty)spans.push([a,b]); begin=i+1;
  }else if(c==='(')depth++; else if(c===')')depth--; else if(c==='[')bracket++; else if(c===']')bracket--;
 }
 return spans;
}
function editNested(input,edit,declarations){
 const d=declarations.get(edit.target);
 if(!d||!Array.isArray(edit.path)||!edit.path.length||!edit.path.every(Number.isInteger))
  fail('INTENT_EDIT','Expected an authored target and a nonempty argument index path');
 if(typeof edit.expression!=='string')fail('INTENT_EDIT','Expected a point expression');
 const replacement=parseStatement(edit.expression);
 if(replacement.id||replacement.mods.length||!Object.hasOwn(relations,replacement.op))
  fail('INTENT_EDIT','Expected a bare mid, foot, median or altitude expression');
 let open=d.part.text.indexOf('('),close=d.part.text.lastIndexOf(')'),selected;
 for(let i=0;i<edit.path.length;i++){
  selected=argumentSpans(d.part.text,open+1,close)[edit.path[i]];
  if(!selected)fail('INTENT_EDIT','Argument path does not exist');
  if(i<edit.path.length-1){open=d.part.text.indexOf('(',selected[0]); close=selected[1]-1;
   if(open<0||open>=close||d.part.text[close]!==')')fail('INTENT_EDIT','Argument path crosses a non-expression');}
 }
 if(!d.part.text.slice(...selected).includes('('))fail('INTENT_EDIT','Selected argument must be a nested point expression');
 return splice(input,d.part,d.part.text.slice(0,selected[0])+edit.expression+d.part.text.slice(selected[1]));
}
function renamePoint(input,edit,declarations,spec){
 const object=select(constructionObjects(spec,declarations),edit.target);
 if(object.kind!=='point'||!name.test(edit.id??''))fail('INTENT_EDIT','Expected a point target and a valid new ID');
 if(declarations.has(edit.id))fail('INTENT_CONFLICT','The ID is already in use');
 if(expandDefinitions(input)!==input)fail('INTENT_EDIT','Rename points in definition sources directly');
 const escaped=object.id.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const token=new RegExp('\\b'+escaped+'\\b','g');
 // Readout arguments may be symbolic quantities rather than point references.
 for(const part of statements(input,true)){
  const node=parseStatement(part.text);
  if(node.op==='read'&&node.args.includes(object.id))fail('INTENT_EDIT','Rename is ambiguous with a readout quantity; edit the source directly');
 }
 return input.replace(/#[^\r\n]*|[^;#\r\n]+/g,part=>part.startsWith('#')?part:part.replace(token,(match,offset)=>{
  const before=part.slice(0,offset),after=part.slice(offset+match.length);
  if(/^\s*(?:label|symbol|style)\s*\([^,]+,/.test(before))return match;
  if(/\.\s*$/.test(before)||/^\s*\(/.test(after))return match;
  return edit.id;
 }));
}
function editConstruction(input,edit,spec,declarations){
 if(edit.op==='rename')return renamePoint(input,edit,declarations,spec);
 if(edit.op==='replace-nested')return editNested(input,edit,declarations);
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
function editNetwork(input,edit,spec){
 const objects=network.objects(input,spec), object=select(objects,edit.target);
 if(object.generated&&object.kind==='node')fail('INTENT_EDIT',spec.generator?'Edit '+spec.generator.name+' to change the generated vertices':'Edit the regular expression that generates this state')
 if(edit.op==='rename'){
  if(!['node','site'].includes(object.kind)||!name.test(edit.id??''))fail('INTENT_EDIT','Expected a node or site and a valid new ID');
  if(spec.family==='molecule'&&!object.placeholder&&edit.id.replace(/\d+$/,'')!==object.symbol)fail('INTENT_EDIT','A rename must preserve the element')
  if(objects.some(o=>o.id===edit.id))fail('INTENT_CONFLICT','The ID is already in use');
  if(spec.kind==='graph')return network.renameVertex(input,object.id,edit.id)
  return input.replace(/"(?:\\.|[^"\\])*"|#[^\r\n]*|[A-Za-z][A-Za-z0-9_]*/g,word=>word===object.id?edit.id:word);
 }
 if(edit.op==='set-argument'){
  if(object.kind==='node'){
   if(edit.index!==0||typeof edit.value!=='string'||typeof JSON.parse(edit.value)!=='string')fail('INTENT_EDIT','Provide one quoted node label at index zero')
   const label=JSON.stringify(JSON.parse(edit.value))
   if(!object.part)return input+';node('+object.id+','+label+')'
   const p=object.part
   return splice(input,p,p.text.replace(/"(?:\\.|[^"\\])*"/,()=>label))
  }
  if(object.kind==='bond'&&edit.index===2){
   if(![1,2,3].includes(edit.value))fail('INTENT_EDIT','Use bond order 1, 2 or 3')
   if(object.generated)return input+';bond('+object.parents.join(',')+','+edit.value+')'
   const p=object.part
   if(argumentSpans(p.text,object.open+1,p.text.lastIndexOf(')')).length===2)
    return splice(input,p,p.text.slice(0,-1)+','+edit.value+')')
  }
  if(!object.part||object.open<0)fail('INTENT_EDIT','Object has no authored arguments');
  const part=object.part, close=part.text.lastIndexOf(')'), spans=argumentSpans(part.text,object.open+1,close), selected=spans[edit.index];
  if(!Number.isInteger(edit.index)||!selected)fail('INTENT_EDIT','Expected an argument index starting at zero');
  const value=typeof edit.value==='number'?decimal(edit.value):edit.value;
  if(typeof value!=='string'||!value||/[;\r\n]/.test(value)||require('./lab-api.cjs')().args(value).length!==1)fail('INTENT_EDIT','Expected one expression');
  return splice(input,part,part.text.slice(0,selected[0])+value+part.text.slice(selected[1]));
 }
 fail('INTENT_EDIT','Use set-argument or rename');
}
function editDrawing(input,edit){
 edit=clone(edit);
 if(!edit||Array.isArray(edit)||typeof edit!=='object')fail('INTENT_EDIT','Expected a JSON edit object');
 const {family,spec,declarations}=model(input);
 if(family==='construction'&&['replace-relationship','set-fraction','replace-nested'].includes(edit.op)&&expandDefinitions(input)!==input)
  fail('INTENT_EDIT','Edit the definition or its use arguments directly to preserve instance bindings');
 if(edit.sourceHash!==undefined&&edit.sourceHash!==sha(input))fail('INTENT_STALE','Source changed since inspection');
 if(edit.op==='set-word'){
  if(family==='scene'||family==='program'){
   const next=require('./machine-program.cjs').withWord(input,edit.value,edit.times,edit.target)
   if(next===input)fail('INTENT_NO_CHANGE','No input word changed')
   return next
  }
  if(family!=='graph'||typeof spec.walk?.word!=='string'||typeof edit.value!=='string'||edit.value.length>128)
   fail('INTENT_EDIT','Choose a graph with a run or nfa input and supply a word')
  const next=network.replaceWord(input,edit.value)
  if(next===input)fail('INTENT_NO_CHANGE','No input word changed')
  if(model(next).spec.walk?.word!==edit.value)fail('INTENT_CONFLICT','Input word did not round-trip')
  return next
 }
 if(edit.op==='set-input'||edit.op==='set-inputs'){
  const fields=numeric.inputs(input,family,argumentSpans)
  if(!fields)fail('INTENT_UNSUPPORTED','Use the family-specific edit for this drawing')
  const changes=edit.op==='set-input'?[edit]:edit.changes
  if(!Array.isArray(changes)||!changes.length||changes.length>64)fail('INTENT_EDIT','Choose between one and 64 numeric inputs')
  const patches=changes.map(change=>({pos:numeric.locate(fields,change,fail),value:decimal(change.value)}))
  patches.sort((a,b)=>b.pos.start-a.pos.start)
  let next=input,end=input.length
  for(const {pos,value} of patches){
   if(pos.end>end)fail('INTENT_CONFLICT','Each input can only change once')
   next=splice(next,pos,value)
   end=pos.start
  }
  if(model(next).family!==family)fail('INTENT_CONFLICT','Input edit changed the drawing family')
  return next
 }
 if(edit.op==='upgrade'){
  if(family!=='construction')fail('INTENT_UNSUPPORTED','Use upgrade for planar point declarations');
  let upgraded=input;
  for(const part of statements(input,true).reverse()){
   const next=part.text.replace(/^(\w+\s*=\s*)point(?=\()/,'$1');
   if(next!==part.text)upgraded=splice(upgraded,part,next);
  }
  if(upgraded===input)fail('INTENT_NO_CHANGE','Upgrade leaves the source unchanged');
  if(JSON.stringify(expandDrawing(upgraded))!==JSON.stringify(expandDrawing(input)))fail('INTENT_CONFLICT','Upgrade changes construction data');
  return upgraded;
 }
 if(family==='space'){
  const item=declarations.get(edit.target)
  if(!item)fail('INTENT_UNKNOWN_TARGET','Name an existing spatial object')
  const {part}=item
  const spans=argumentSpans(part.text,part.text.indexOf('(')+1,part.text.lastIndexOf(')'))
  if(edit.op!=='set-argument'||!Number.isInteger(edit.index)||!spans[edit.index]||!Number.isFinite(edit.value))
   fail('INTENT_EDIT','Choose a numeric spatial argument and a finite number')
  const [a,b]=spans[edit.index]
  if(!Number.isFinite(Number(part.text.slice(a,b))))fail('INTENT_EDIT','Choose a numeric spatial argument')
  const next=splice(input,{start:part.start+a,end:part.start+b},decimal(edit.value))
  if(next===input)fail('INTENT_NO_CHANGE','Edit leaves the source unchanged')
  model(next)
  return next
 }
 if(['scene','program','section','curve','projection','lab','equation'].includes(family))fail('INTENT_UNSUPPORTED','Use set-input with a path from detailed inspection')
 const next=(family==='graph'||family==='schematic')?editNetwork(input,edit,spec):family==='model'?editModel(input,edit,declarations):family==='sphere-section'?editSphere(input,edit):editConstruction(input,edit,spec,declarations);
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
