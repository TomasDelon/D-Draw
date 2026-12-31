// Tracks specify independent controls. Derived points are always solved by the SDK.
const {expandDrawing}=require('./drawing.cjs');
const {profileDescription,resolveProfile}=require('./profiles.cjs');
const {sha}=require('./json-data.cjs');

const {parameters}=require('./trajectory.cjs');

function prepare(drawing,context,classic,previousView,priorAxis){
 const study=require('./compiler.cjs').captureFrames(drawing.spec,context.profile,context.theme,classic,previousView,priorAxis);
 const frame=require('./motion-svg.cjs').followLabels(drawing,phase=>study.frame(parameters(drawing,study.initial,phase)));
 const svg=({nodes,footer})=>study.header+nodes.map(study.node).join('')+footer+'</g></svg>';
 return {...study,frame,svg};
}

function drawingSampler(input,options={}){
 const profile=resolveProfile(options.profile,options.theme?{theme:options.theme}:undefined);
 const context=profileDescription(profile,options.hostTheme);
 const paint=require('./paint.cjs')(input,require('./profiles.cjs').runtimeProfile(profile,context.theme).colors);
 if(paint){
  const inner=drawingSampler(paint.source,options);
  return {...inner,sample(phase){const r=inner.sample(phase);return {...r,svg:paint.apply(r.svg)}}};
 }
 if(require('./drawing-family.cjs').compactCut(input))return require('./cut.cjs').sectionSampler(input,context);
 const drawing=expandDrawing(input,options.classic===true);
 const renderer=require('./figure.cjs').figureRenderer(drawing,require('./profiles.cjs').runtimeProfile(profile,context.theme,!options.classic),
  source=>sampleDrawing(source,0,options),false,false,false,false,options.formerGraph?'graphPorts':options.formerProjection?'projectionInks':false);
 if(renderer)return renderer;
 const prepared=prepare(drawing,context,options.classic);
 return {seconds:drawing.seconds,moving:drawing.tracks.length>0,sample(phase){
  const result=prepared.frame(phase);
  return {svg:prepared.svg(result),observations:result.observations};
 }};
}
function compileSampler(input,options){
 const prepared=drawingSampler(input,options);
 return phase=>{
  if(!Number.isFinite(phase)||phase<0||phase>1)throw RangeError('Expected phase in [0,1]');
  return prepared.sample(phase);
 };
}
function sampleDrawing(input,phase,options){return drawingSampler(input,options).sample(phase)}

function animateDrawing(drawing,context,classic,previousView,priorAxis){
 const study=prepare(drawing,context,classic,previousView,priorAxis);
 const svg=require('./motion-svg.cjs').motionSVG(drawing,study);
 const {theme,profileHash,themeResolution}=context;
 return {status:'ready',mode:'compiled',format:'animated-svg',theme,profileHash,themeResolution,
  id:study.spec.id,title:study.spec.title,profileCoverage:study.coverage,geometryWarnings:study.spec.warnings||[],
  svg,metrics:{bytes:Buffer.byteLength(svg),sha256:sha(svg)}};
}
module.exports={compileSampler,sampleDrawing,drawingSampler,animateDrawing};
