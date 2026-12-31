// Special drawing families share one portable dispatch path in Studio and Node.
function parseFigure(source,sampled=false,memo){
 if(typeof source!=='string')return;
 if(source.length>8192)throw TypeError('Drawing source must be at most 8192 characters');
 if(source.startsWith('scene('))return require('./scene.cjs').parse(source);
 if(source.startsWith('model()')&&require('./model-calls.cjs').driver(source))return require('./model-driver.cjs').parse(source,sampled,memo);
 if(/^model\(\)/.test(source))return require('./model.cjs').parse(source,memo,sampled);
 if(source.startsWith('field3('))return require('./field3.cjs').parse(source);
 // A level set uses the existing linked section solver and its own domain checks.
 source=source.replace(/^surface\(\s*implicit\s*,\s*/,'level3(');
 const family=require('./drawing-family.cjs');
 const experiment=require('./lab.cjs').parse(source);if(experiment)return experiment;
 if(family.section(source))return require('./section.cjs').parse(source);
 if(family.equation(source))return require('./equation.cjs').parse(source);
 if(source.startsWith('gallery('))return {spec:require('./originals.cjs').parseOriginal(source),seconds:0};
 if(source.startsWith('molecule()')||source.startsWith('circuit()')||source.startsWith('truss()'))return require('./schematic.cjs').parse(source);
 if(source.startsWith('graph()')){
  const derived=require('./graph-transform.cjs').lowerGraph(source,true)
  if(derived?.source.startsWith('scene('))return {...require('./scene.cjs').parse(derived.source),derived}
  const spec=require('./graph.cjs').parseGraph(derived?.source??source)
  return {spec,...(derived?{derived}:{}),seconds:spec.walk ? (spec.walk.steps||spec.walk.vertices).length*.8 : 0}
 }
 if(source.startsWith('data()'))return {spec:require('./data-figure.cjs').parseData(source),seconds:0};
 if(source.startsWith('panels()')){
  const panels=source.slice(8).trim().split(/^---[ \t]*\r?$/m).map(s=>s.trim());
  if(panels.length<2||panels.length>4||panels.some(s=>!s||s.startsWith('panels()')))
   throw TypeError('Use two to four nonempty drawings separated by a line containing --- without nesting panels');
  return {spec:{kind:'panels',panels},seconds:0};
 }
}
function tile(svg,i){
 const prefix='panel'+i+'-';
 // Only compiler-created, static documents reach this function.
 const content=svg.replace(/^(<svg\b[^>]*>)/,tag=>tag.replace(/ (width|height)="[^"]*"/g,'')
  .replace('<svg ','<svg x="'+(i%2*528)+'" y="'+(Math.floor(i/2)*372)+'" width="520" height="360" '))
  .replace(/( id="|url\(#| href="#| xlink:href="#| aria-labelledby="| aria-describedby=")([\w.-]+)/g,(_,lead,id)=>lead+prefix+id);
 return content;
}
function panelsRenderer(spec,poster){
 function sample(){
  const children=spec.panels.map((source,i)=>{
   try{return poster(source)}catch(e){throw TypeError('Panel '+(i+1)+' — '+e.message)}
  });
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1048 '+(children.length>2?732:360)+'" role="img"><title>Comparison</title>'+
   children.map(({svg},i)=>tile(svg,i)).join('')+'</svg>';
  return {svg,observations:{panels:children.map(r=>r.observations)},id:'panels',title:'Comparison',warnings:children.flatMap(r=>r.warnings||[])};
 }
 return {moving:false,seconds:0,sample,render(format){
  if(format!=='static-svg')throw TypeError('Panels require static-svg');
  return sample();
 }};
}
// Preserve the original emitted programs. Scoped rules also apply to replacement
// geometry during orbit, without scaling transparent pointer targets.
function strokeProfile(renderer,scale){
 if(scale===1)return renderer;
 function style(result){
  const widths=new Set(Array.from(result.svg.split('<script')[0].matchAll(/ stroke-width="([.0-9]+)"/g),m=>m[1]));
  const scope='[data-stroke-scale="'+scale+'"]';
  const rules=[...widths].filter(w=>+w>0&&+w<10).map(w=>scope+' [stroke-width="'+w+'"]{stroke-width:'+ +(scale*w).toFixed(4)+'}').join('');
  return {...result,svg:result.svg.replace(/^<svg ([^>]+)>/,(_,attrs)=>'<svg data-stroke-scale="'+scale+'" '+attrs+'><style>'+rules+'</style>')};
 }
 return {...renderer,render:(...a)=>style(renderer.render(...a)),sample:t=>style(renderer.sample(t))};
}
function figureRenderer(drawing,design,poster,previous=false,previousCanvas=false,previousView=false,old=false,priorCues=false){
 const previousInks=!!priorCues||!!old;
 if(priorCues==='projectionInks')priorCues=false;
 if(priorCues==='cameraLight'){design={...design,cameraLight:true};priorCues=false}
 if(priorCues==='mixedOrder'){design={...design,priorMixed:true};priorCues=false}
 if(priorCues==='panelOffsets'||priorCues==='facetVisibility'){
  design={...design,priorPanelOffsets:priorCues==='panelOffsets',priorFacetVisibility:true}
  priorCues=false
 }
 if(drawing.spec.kind==='model'&&(priorCues||previous||old)){
  design={...design,priorPlacement:true}
  if(priorCues==='positions')priorCues=false
 }
 const priorHandles=previousCanvas==='handles';
 let renderer=familyRenderer(drawing,design,poster,previous,priorHandles||previousCanvas,previousView,old,priorCues);
 if(drawing.derived){
  const base=renderer
  const enrich=result=>({...result,observations:{...result.observations,...drawing.derived.observations}})
  renderer={...base,render:(...a)=>enrich(base.render(...a)),sample:(...a)=>enrich(base.sample(...a))}
 }
 if(drawing.spec.kind==='model'&&!priorCues&&!old&&!previous&&!previousCanvas)
  renderer=strokeProfile(renderer,design.geometry.strokeScale);
 if(!previous&&!previousCanvas&&['section','equation'].includes(drawing.spec.kind))
  renderer=require('./publication.cjs').projected(renderer,design,previousInks);
 const {spec}=drawing;
 if(!renderer||!['lab','section','space','equation','gallery','field3','model','graph','schematic','scene'].includes(spec.kind))return renderer;
 const linked=spec.kind==='gallery'&&Object.keys(spec.state.params).length>0;
 const flat=(spec.kind==='model'&&!spec.scene&&spec.layers.every(l=>l.flat))||spec.kind==='gallery'&&!linked&&!spec.state.camera;
 if(flat&&old===true)return renderer;
 return {...renderer,render:(format,t)=>require('./navigation.cjs').attach(renderer.render(format,t),format,design.interaction.zoom,linked||spec.kind==='lab',previous,previousCanvas===true,old,flat,design.interaction)};
}
function familyRenderer(drawing,design,poster,previous,priorHandles,previousView,old,priorCues){
 const priorStyle=!!priorCues||old||previous
 if(priorCues==='notation'){
  priorCues=false
  design={...design,vectors:{arrowSize:10,arrowhead:'open'}}
 }
 const colors=design.palette[design.theme],zoom=design.interaction.zoom;
 const {spec}=drawing;
 switch(spec.kind){
  case 'scene':{
   const scene=require('./scene.cjs')
   const previous=drawing.derived?.previousSource
   return scene.renderer(previous&&priorCues==='graphPorts'?scene.parse(previous).spec:spec,design)
  }
  case 'model':return spec.scene?require('./model-driver.cjs').renderer(spec,design,priorCues==='stage'||(['orbit','frontier','spatial','sampled','targets'].includes(priorCues)&&priorCues)):require('./model-view.cjs')(spec,design,priorCues==='orbit'||(priorCues==='targets'?'targets':priorCues?'spatial':false));
  case 'field3':return require('./field3.cjs').renderer(spec,design.theme,zoom);
  case 'lab':return require('./lab.cjs').renderer(spec,design,previous,priorHandles,!old&&priorCues!==true,priorCues==='science',!!priorCues);
  case 'section':return strokeProfile(require('./section.cjs').renderer(spec,design.theme,zoom,!!priorCues),drawing.classic?1:design.geometry.strokeScale);
  case 'equation':return strokeProfile(require('./equation.cjs').renderer(spec,design.theme,zoom,previousView,old,priorCues==='science'),drawing.classic?1:design.geometry.strokeScale);
  case 'gallery':return require('./originals.cjs').originalRenderer(spec,design.theme,zoom,previous);
  case 'space':return require('./space-svg.cjs').spaceRenderer(drawing,colors,zoom);
  case 'schematic':return require('./schematic.cjs').renderer(spec,design,!!priorCues,priorStyle);
  case 'graph':return require('./graph.cjs').graphRenderer(spec,colors,design,drawing.classic,!!priorCues&&!['markers','stateColors','wideStates','graphPorts'].includes(priorCues),priorCues==='markers',priorCues==='stateColors',priorCues==='wideStates',!!priorCues||previous||drawing.classic);
  case 'data':return require('./data-figure.cjs').dataRenderer(priorCues ? {...spec,details:true,legacy:true} : spec,colors,design);
  case 'panels':return panelsRenderer(spec,poster);
 }
}
module.exports={parseFigure,figureRenderer};
