const spatial=require('./equation-engine.cjs');
const {paint,stable}=require('./scene-paint.cjs');
const {trace}=require('./original-motion.cjs');
const current=spatial();
function parse(source){
 return {spec:{kind:'equation',state:current.parse(source)},seconds:6};
}
function renderer({state},theme,zoom,previousOrbit,old,priorDepth=false){
 const factoryV5=priorDepth?require('./equation-v5.cjs'):spatial;
 const draw=priorDepth?factoryV5():current;
 const id=state.geometry.kind;
 const moving=!state.geometry.objects||state.geometry.objects.some(o=>o.kind!=='point');
 let motion;
 function render(format,phase=0,sampling=false){
  if(!Number.isFinite(phase)||phase<0||phase>1)throw RangeError('Expected phase in [0,1]');
  const animated=format==='animated-svg';
  const observations={...state};
  let svg;
  if(animated&&!moving)throw TypeError('An isolated set of points has no path to animate');
  if(moving&&(animated||sampling||phase>0)){
   if(!motion){
    const tracks=[];
    const base=paint(stable(draw(id,{...state,tracks})),theme);
    motion=trace(tracks,base,theme==='dark'?'#ededed':'#202020');
   }
   const frame=motion(animated,phase);
   svg=frame.svg;observations.points=frame.points;
  }else svg=paint(stable(draw(id,state)),theme);
  if(format==='interactive-svg'){
   const objects=state.geometry.objects;
   const customMesh=(objects||[state.geometry]).some(o=>o.mesh||o.triangles||o.adaptive||o.normals||o.minorRadius);
   const layered=!priorDepth&&objects?.some(o=>o.v)&&objects.some(o=>o.kind==='curve3'&&!o.tubeRadius);
   const factory=layered||customMesh||state.camera.projection||state.camera.lighting?factoryV5:!objects?require('./equation-v1.cjs'):
    objects.some(o=>o.curves)?require('./equation-v4.cjs'):
    objects.some(o=>o.tubeRadius!==undefined)?require('./equation-v3.cjs'):require('./equation-v2.cjs');
   svg=require('./original-controls.cjs')(svg,{spatial:factory},{id,type:'spatial',labels:[]},state,theme,zoom,stable);
   if(!old&&!objects&&state.geometry.v&&!customMesh&&!state.camera.projection&&!state.camera.lighting)svg=require('./tube-orbit.cjs')(svg,require('./surface-orbit.cjs'));
   if(!previousOrbit&&!state.camera.projection&&!state.camera.lighting&&objects?.length&&objects.every(o=>o.tubeRadius!==undefined))
    svg=(old===true?require('./tube-orbit-v1.cjs'):old||objects.length>1?require('./tube-orbit-v2.cjs'):require('./tube-orbit.cjs'))(svg);
  }
  return {svg,title:id,id,observations};
 }
 return {seconds:moving?6:0,moving,render,sample:t=>render('static-svg',t,true)};
}
module.exports={parse,renderer};
