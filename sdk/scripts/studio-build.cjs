// Bundle trusted SDK sources at build time. The editor only parses user data.
const fs=require('node:fs'),path=require('node:path');
const {collect,loader,root}=require('../../scripts/modules.cjs');
const {resolveProfile,runtimeProfile,digest,contrast}=require('../profiles.cjs');
const {renderDiagram}=require('../compiler.cjs');
const {expandDrawing}=require('../drawing.cjs');
const {validateConstruction}=require('../validate-construction.cjs');
const {validateCurveStudy}=require('../validate.cjs');
const {validateProjection}=require('../validate-projection.cjs');
const {json,stabilizeSamples}=require('../svg-markup.cjs');
const sdk=path.dirname(__dirname);
const read=file=>fs.readFileSync(path.join(sdk,file),'utf8');
const out=path.join(sdk,'output/studio');
const studies=require('../studies.cjs').studies.map(item=>({...item,source:require('../studies.cjs').readStudy(item.key)}));

// The live runtime is compiler-owned and invariant for each kind and theme.
// Extract the one data slot from an actual uncompressed export. Fail the build
// if the SDK ever changes this contract. No text from the editor is evaluated.
function interactiveTemplate(source,profile){
 const input=expandDrawing(source).spec;
 const {kind,...data}=input;
 const normalized=({projection:validateProjection,curve:validateCurveStudy,construction:validateConstruction})[kind](data,profile);
 stabilizeSamples(normalized);
 const {svg}=renderDiagram(input,{profile,format:'interactive-svg',compress:false,drawing:true,old:true,priorAxis:false});
 const parts=svg.slice(svg.indexOf('<style>'),-6).split(json(normalized));
 if(parts.length!==2)throw Error('Missing unique compiled study data slot for '+source);
 return parts;
}
const themes={};
for(const theme of ['light','dark']){
 const profile=resolveProfile({theme});
 const construction='B=(-2,0);C=(2,0);A=slide(B,C);Y=slide(A,C);O=(0,0);X=intersectLine(B,C,O,1,1);I=incenter(B,C,A);T=contact(C,O,1,1);circle(O,A);circle(O,1);circle(O,2);line(B,C);names(B,X);Z=drag(2,2);outside(Z,O,1);W=meetSegments(Z,O,B,C).hide;triangle(B,C,Z).rounded;J=mid(B,Z);drive(J);K=mid(W,B).optional';
 const fixtures={projection:'project(3,4,1,0)',curve:'tangent(sin,0)',construction,trace:construction+';move(A,1,0);trace(A)',copies:construction+';copies(1,.5,B,C,O).fill'};
 const programs=Object.fromEntries(Object.entries(fixtures).map(([k,source])=>[k,interactiveTemplate(source,profile)]));
 themes[theme]={design:runtimeProfile(profile,theme,true),priorFonts:runtimeProfile(profile,theme).fonts,profileHash:digest(profile),programs};
}
const modules=collect(['scene-program.cjs','machine-program.cjs','motion-preference.cjs','compact-motion.cjs','paint.cjs','space-svg.cjs','path-lock.cjs','drawing-document.cjs','cut-svg.cjs','drawing.cjs','motion-svg.cjs','validate-construction.cjs','validate-projection.cjs','validate.cjs','svg-markup.cjs','trace-layer.cjs'].map(x=>'sdk/'+x),true);
// Preserve whitespace of emitted functions because it contributes to revision digests.
for(const [id,module] of modules)module.out=fs.readFileSync(path.join(root,id),'utf8');
// Browser trig may differ by one ULP. Use the build host's unit polygons
// to reproduce historical molecular coordinates exactly.
const rings=Array.from({length:10},(_,i)=>require('../ring-sites.cjs')(i+3));
modules.get('sdk/ring-sites.cjs').out='const rings='+JSON.stringify(rings)+';module.exports=n=>rings[n-3]';
const data={version:require('../package.json').version,themes,studies};
const studyCode=['study-core','coordinates','construction','projection','declarative'].map(file=>{
 const code=read('source/'+file+'.js');
 return file==='construction'?code+'\n'+require('../layout-drawing.cjs').symbolProgram(code).replace('function registerConstruction(','function registerSymbols('):code;
}).join('\n;\n');
const runtime=read('scripts/studio-runtime.js').replace('/*CONTRAST*/',()=>String(contrast)).replace('/*STUDY*/',()=>studyCode);
function compiler(studies=[]){
 return [loader(modules,true),'const data='+json({...data,studies}),runtime].join('\n;\n')
}
module.exports={compiler}
if(require.main===module){
 const site=require('../../gallery/site/template.cjs')
 const {face,license}=site.typography()
 const script=[compiler(studies),site.read('theme.js'),read('scripts/studio-ui.js')].join('\n;\n')
 const html=read('scripts/studio.html').replace('<title>',site.icon+'<title>').replace('/*APPEARANCE_CSS*/',()=>face+'\n'+site.read('scroll.css')).replace('/*STUDIO*/',()=>script.replace(/<\/script/gi,'<\\/script'))
 fs.mkdirSync(out,{recursive:true})
 fs.writeFileSync(path.join(out,'index.html'),html+'\n<!-- Inter font\n'+license+'-->')
 console.log(studies.length,'studies',Buffer.byteLength(html),'bytes',out)
 const galleryCode=compiler(studies.filter(s=>s.key.startsWith('gallery-')))
 fs.writeFileSync(path.join(out,'gallery.html'),read('scripts/scientific-gallery.html').replace('/*STUDIO*/',()=>galleryCode.replace(/<\/script/gi,'<\\/script')))
}
