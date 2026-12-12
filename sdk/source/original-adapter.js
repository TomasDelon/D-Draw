// Bridge the original geometry backends to the same actions, parameters,
// lifecycle and history contract as mountStudy. No second document or boot.
function mountOriginal(engine,demo,root,config,{listen,equations,describe,layout}){
 const initial=engine.snapshot(),props=provider.descriptor(config.id).props;
 const polish=presentation.native(demo.id,root);
 function sync(){
  const {params,zoom}=engine.snapshot(),[rows,info]=demo.read(params,zoom);
  const available=polish?.available();
  equations(rows,Object.fromEntries(Object.entries(info).filter(([k])=>!available||available.includes(k))));
 }
 function setParameters(values){
  if(engine.busy())throw Error('Finish the current gesture before changing parameters');
  if(!values||typeof values!=='object'||Array.isArray(values))throw TypeError('Expected parameter record');
  const proto=Object.getPrototypeOf(values);
  if(proto&&Object.getPrototypeOf(proto)!==null)throw TypeError('Expected parameter record');
  const patch={};
  for(const k of Reflect.ownKeys(values)){
   const d=Object.getOwnPropertyDescriptor(values,k);
   if(typeof k!=='string'||!Object.hasOwn(props,k)||!Object.hasOwn(d,'value'))throw TypeError('Unknown parameter');
   const v=d.value,p=props[k];
   if(p.enum?!p.enum.includes(v):!Number.isFinite(v)||v<p.minimum||v>p.maximum)throw RangeError('Invalid value for '+k);
   patch[k]=v;
  }
  if(!engine.set(patch))throw RangeError('Parameter edit rejected');
 }
 function action(name,value){
  if(name==='link'){
   polish?.focus(value,'linked');
   const m=demo.mapping[value];
   const handle=m?.handle&&root.querySelector('#md-handle-'+m.handle)?m.handle:undefined;
   const object=m?.object&&root.querySelector('#md-object-'+m.object)?m.object:undefined;
   engine.highlight({handle,object});
   return;
  }
  if(name==='preset'){
   if(!engine.restore({...initial,params:{...initial.params,...value}}))throw Error('Preset rejected');
  }else if(['reset','undo','redo'].includes(name))engine[name]();
  else if(design?.interaction.zoom!==false){
   const s=engine.snapshot(),z=name==='fit'?1:clamp(s.zoom*(name==='in'?1.6:1/1.6),1,6);
   engine.restore({...s,zoom:z,offset:z===1?[0,0]:s.offset});
  }
 }
 function snapshot(){
  const {params:p,zoom:z,offset}=engine.snapshot();
  return {p,z,offset};
 }
 engine.setHints(false);
 engine.setSnapPoints(design?.interaction.snapping==='never'?{}:demo.snaps||{});
 listen(root,'md-polish-target',e=>describe(e.detail.key,null,'',e.detail.mode));
 listen(root,'md-change',sync);
 listen(window,'resize',layout);
 sync();
 return {action,snapshot,setParameters,historyState:engine.historyState,exportSVG:engine.exportSVG,
  destroy(){polish?.destroy();engine.destroy()}};
}
