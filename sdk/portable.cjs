// Build-time portable SVG adapter. All executable code comes from the trusted
// SDK sources. Caller-provided specifications are validated data, never code.
const vm=require('node:vm');
const zlib=require('node:zlib');
const crypto=require('node:crypto');
const {runtimeProfile,changedPaths}=require('./profiles.cjs');
const {buildOriginal,originalDesign,compactMesh}=require('./native-build.cjs');
const {escape,decode,json,cdata,formulaPoster}=require('./svg-markup.cjs');
// The profile affects presentation rules, never coordinates or mathematical constraints.
function styledCSS(css,p){
 if(!p)return css;
 const a=p.animation;
 css=css.replaceAll('190ms',a.focusMs+'ms').replaceAll('*.52','*'+a.unrelatedOpacity).replaceAll('*.80','*'+a.contextOpacity).replace('opacity:.58','opacity:'+a.unrelatedOpacity);
 if(p.interaction.focus==='off')css+='\n#canvas .lit:not(text,.halo,.hot){stroke-width:var(--md-width,1.9px)}';
 if(a.reducedMotion==='always')css+='\n*{transition:none!important;animation:none!important}';
 return css;
}
// Capture runs only in the compiler. A portable document needs neither
// HTML readout spans nor the other rendering backend's drawing primitives.
function liveSources(native,core,{stripFunction,presentationSource}){
 const omit=(src,names)=>names.reduce(stripFunction,src);
 const drawing=['captureStudy'];
 const ui=['setTerm'];
 if(native){
  drawing.push('studyNode','studyPrimitives','lineDistance','dist');
  ui.push('reconcile','updateCaption','assignIds');
 }else ui.push('screenDistance');
 const presentation=omit(presentationSource(native),ui)
  .replace('numberTokens,setTerm,','numberTokens,')
  .replace('focusTimer,reconcile,',native?'focusTimer,':'focusTimer,reconcile,');
 return [presentation,omit(core,drawing)];
}
function buildPortable(entry,options,toolkit){
 const markup=require('./svg-markup.cjs');
 const {node,attrs}=options.drawing?{node:markup.drawingNode,attrs:markup.drawingAttrs}:markup;
 const {read,nativeIndex,factory,getFamily,pruneFamily,presentationSource,runtimeSource,quantitySource,stripFunction,specSource,specRegister}=toolkit;
 const requestedTheme=options.theme??'light';
 if(!['light','dark','auto'].includes(requestedTheme))throw RangeError('Invalid theme');
 const theme=requestedTheme==='dark'?'dark':'light',native=!!entry.native,custom=entry.kind==='spec';
 const quality=options.posterQuality??'full',inline=options.format==='inline-svg';
 if(options.posterQuality!=null&&!['full','preview'].includes(options.posterQuality))throw RangeError('Expected full or preview poster quality');
 const family=custom?'':pruneFamily(getFamily(entry.family),new Set([entry.id]));
 // The native registration and readout functions are needed, but the HTML
 // iframe adapter is not. Strip both declarations, not the math.
 const recipeSource=native?stripFunction(stripFunction(family,'frameBridge'),'mountNative'):family;
 const design=options.profile&&(!native||changedPaths(options.profile).some(k=>k!=='theme'&&k!=='rendering.posterQuality'))?runtimeProfile(options.profile,theme,custom&&!options.classic):null;
 if(native&&design)design.original=originalDesign(entry,options.profile,theme);
 const designCode='const designProfile='+json(design)+';\n';
 const core=read('study-core.js'),register=custom?specSource(entry,options)+'\nconst customRanges={};\n'+specRegister(entry):recipeSource;
 const n=native?nativeIndex[entry.id]:null,original=native?read('native/'+entry.id+'-poster.svg'):null;
 const styleCode=design?.original?.style?read('original-style.js')+'\n':'';
 const originalFrame=native&&theme==='light'&&entry.preset==null&&quality==='full';
 const stockPoster=originalFrame&&!design?.original?.styledPoster;
 let config={id:entry.id,theme},nativeSource='',liveFactories=0;
 if(native){config=JSON.parse(decode(original.match(/<metadata id="md-config">([\s\S]*?)<\/metadata>/)[1]));config.theme=theme;config.continuousDrag=true;
  if(config.timeline)throw Error('Unexpected timeline on original recipe');
  nativeSource=styleCode+buildOriginal(entry,n,factory,design,false,true,originalFrame).code;
 }
 // Trusted local source evaluation, only to capture initial geometry. The VM
 // is not a security sandbox for arbitrary third-party recipes.
 const selection=`const demo=cases.find(d=>d.id===${json(entry.id)});if(!demo)throw Error('Missing recipe');\n`;
 const preset=`const preset=${json(entry.preset??null)};const patch=preset===null?{}:demo.presets.find(p=>p[0]===preset)[1];\n`;
 const code=designCode+core+'\nconst cases=[],add=d=>cases.push(d);\n'+register+'\n'+selection+preset+nativeSource+`\nObject.assign(colors,${theme==='dark'?'darkColors':'lightColors'});`;
 const ctx=vm.createContext({structuredClone,console});
 const snapshot=vm.runInContext(code+(native?`\nconst initial={...Object.fromEntries(Object.entries(provider.descriptor(${json(config.id)}).props).map(([k,p])=>[k,p.default])),...${json(config.params)},...patch};\n({params:initial,rows:demo.read(initial,1)[0],palette:colors,markup:${stockPoster?'null':`renderNative(provider.recipe(${json(config.id)},initial,${json(theme)},{preview:${options.posterQuality==='preview'}}),{theme:${json(theme)},prefix:'poster'})`}})`:`\ndemo.initial={...demo.initial,...patch};\n({...captureStudy(demo),palette:colors})`),ctx,{timeout:15000});
 let artwork;
 if(native){config.params={...config.params,...snapshot.params};
  // Preserve the approved exact original fallback for the original light state.
  artwork=stockPoster?original.match(/<g id="md-poster">([\s\S]*)<\/g>\s*<\/svg>\s*$/)?.[1]:snapshot.markup;
  if(!artwork)throw Error('Missing original artwork');
  if(entry.id==='sphere')artwork=compactMesh(artwork);
  artwork=artwork.replace(/^<svg /,'<svg x="0" y="0" width="520" height="300" ');
 }else artwork=snapshot.nodes.map(node).join('');
 const w=native?520:640,h=native?300:360,rows=snapshot.rows,extra=rows.length*(native?21:26)*(design?.typography.scale??1)+(rows.length?(native?12:15):0),total=h+extra;
 const title=escape(entry.title),metadata=native?'<metadata id="md-config">'+escape(JSON.stringify(config))+'</metadata>':'';
 const poster='<g id="md-poster"><rect width="'+w+'" height="'+total+'" fill="'+snapshot.palette.paper+'"/>'+artwork+formulaPoster(rows,w,h,snapshot.palette,(native?14:17)*(design?.typography.scale??1),design)+'</g>';
 let shell='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 '+w+' '+total+'" width="'+w+'" height="'+total+'" role="img" aria-label="'+title+'"><title>'+title+'</title>'+metadata+poster;
 if(options.drawing&&!native&&!options.previousView&&!options.classic&&!options.previousCanvas&&!options.priorBranches)
  shell=require('./drawing-document.cjs').fitPlanar(shell);
 if(toolkit.sampler){
  const capture=vm.runInContext(`params=>{
   demo.validate(params);
   return {...captureStudy(demo,params),observations:demo.observe(params)};
  }`,ctx);
  const initial=structuredClone(vm.runInContext('demo.initial',ctx));
  function frame(params){
   const {nodes,rows,observations}=capture(params);
   if(rows.length!==snapshot.rows.length)throw Error('Variable layout is not supported in a timeline');
   const footer=formulaPoster(rows,w,h,snapshot.palette,17*(design?.typography.scale??1),design);
   return {nodes,footer,observations:structuredClone(observations)};
  }
  const header=shell.slice(0,shell.indexOf('/>',shell.indexOf('<rect '))+2);
  return {initial,frame,header,node,attrs,escape};
 }
 let program='',script='';
 if(options.format!=='static-svg'){
  let runtime=runtimeSource(!native).replace('window.mdPresentation=presentation;','');
  if(!native&&!options.previousCanvas&&!options.classic&&!options.priorBranches)
   runtime=require('./layout-drawing.cjs').canvasBackground(runtime,true);
  // The untransformed group reflects the nested SVG's viewBox zoom in Firefox.
  // Keep the earlier spelling when reproducing old drawing revisions.
  if(options.legacyOutput||!options.drawing)runtime=runtime.replaceAll('art.getScreenCTM()', 'svg.getScreenCTM()');
  // No gallery globals, storage, navigation or page chrome enter the SVG.
  const quantities=custom?'function quantityRanges(id,key){return customRanges[id]?.[key]??[]}':quantitySource(new Set([entry.id]),false);
  const lock=options.lockedTracks?require('./path-lock.cjs').lockProgram(entry.specKind,options.lockedTracks):'';
  const study=(options.priorBranches?require('./layout-drawing.cjs').priorBranches(register):register)+lock+'\n;\n'+quantities;
  // The offline gallery can share the surrounding runtime. Delimit only
  // build-time source that comes from the compiler's own inline emitter.
  const grouped=inline&&!native;
  const declarations=[designCode,...liveSources(native,core,toolkit),runtime,
   grouped?'/* study:start */\n'+study+'\n/* study:end */':study,
   grouped?selection.replace(json(entry.id),'config.id'):selection,preset,
   inline?stripFunction(read('svg-host.js'),'installPortableBridge'):read('svg-host.js')].join('\n;\n');
  const live=native?buildOriginal(entry,n,factory,design,inline):null;
  liveFactories=live?.modules??0;
  const setup=`\nObject.assign(colors,config.theme==='dark'?darkColors:lightColors);root.dataset.theme=config.theme;root.style.colorScheme=config.theme;`+(native?styleCode+live.code+read('original-adapter.js'):'\ndemo.initial={...demo.initial,...patch};');
  if(inline){
   // This function is emitted at build time as ordinary JavaScript, not evaluated
   // from an arbitrary SVG string. Only the trusted compiler generates it.
   program=`(function initialize(root){'use strict';const owner=root.ownerDocument,scope=root.getRootNode();
const document={documentElement:root,getElementById:id=>scope.getElementById(id),createElement:owner.createElement.bind(owner),createElementNS:owner.createElementNS.bind(owner),createDocumentFragment:owner.createDocumentFragment.bind(owner),importNode:owner.importNode.bind(owner),elementFromPoint:(x,y)=>scope.elementFromPoint(x,y)};
const config=${json(config)};\n`+declarations+setup+`\nreturn mountPortable(root,demo,config);})`;
  }else program=`(()=>{'use strict';const root=document.documentElement;const originalBox=root.getAttribute('viewBox');try{const config=${json(config)};\n`+declarations+setup+`\nconst api=mountPortable(root,demo,config);installPortableBridge(root,api);}catch(e){try{root.mathDiagrams?.destroy()}catch{}const poster=root.querySelector('#md-poster');poster?.removeAttribute('display');for(const el of [...root.children])if(!['title','metadata','style','script'].includes(el.localName)&&el!==poster)el.remove();root.setAttribute('viewBox',originalBox);root.removeAttribute('style');root.setAttribute('data-md-error',String(e.message||e));console.error(e)}})();`;
  if(!options.old)program=require('./viewport.cjs').controls(program,native,options.priorCues,options.profile?.interaction);
  if(inline){
   const svg=shell+'</svg>',css=styledCSS(read('svg-style.css'),design).replace(':root{',':host{');
   return {svg,initializer:program,css,width:w,height:total,theme,metrics:{bytes:Buffer.byteLength(svg)+Buffer.byteLength(program)+Buffer.byteLength(css),posterBytes:Buffer.byteLength(poster),sourceBytes:Buffer.byteLength(program),diagrams:1,nativeFactories:liveFactories,posterQuality:quality}};
  }
  const payload=options.compress===false?'':zlib.gzipSync(program,{level:9}).toString('base64');
  const boot=options.compress===false?program:require('./drawing-document.cjs').compressedBoot(payload);
  // Firefox dispatches clicks on unpainted nested SVG areas to the outer
  // document. Use the existing invisible handle disk as the hit surface.
  const handles=options.drawing?'\n#canvas .halo{pointer-events:all}':'';
  script='<style>'+cdata(styledCSS(read('svg-style.css'),design)+handles)+'</style><script type="application/ecmascript">'+cdata(boot)+'</script>';
 }
 const svg=shell+script+'</svg>';
 return {svg,metrics:{bytes:Buffer.byteLength(svg),posterBytes:Buffer.byteLength(poster),sourceBytes:Buffer.byteLength(program),sha256:crypto.createHash('sha256').update(svg).digest('hex'),diagrams:1,nativeFactories:liveFactories,posterQuality:quality},width:w,height:total,theme};
}
module.exports={buildPortable};
