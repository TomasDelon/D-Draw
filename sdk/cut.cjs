// Fixed grammar. Only validated numbers, booleans and profile colors reach the SVG.
const {sha}=require('./json-data.cjs');
const {changedPaths}=require('./profiles.cjs');
const {cutSVG,parseCut,sectionAt}=require('./cut-svg.cjs');
function renderCut(input,c){
 return renderState(parseCut(input),c);
}
function renderState(cut,c){
 const {format,theme,profileHash,profile}=c;
 if(!require('./formats.cjs').sectionFormats.includes(format))throw RangeError('Sections require an SVG format');
 const result=cutSVG(cut,c);
 const {svg,id,title}=require('./navigation.cjs').attach(result,format,profile.interaction.zoom,false,c.previous,c.previousCanvas,c.old,false,profile.interaction);
 const interactive=format==='interactive-svg';
 const profileCoverage={applied:[],notApplicable:[],unsupported:[]};
 for(const key of changedPaths(profile)){
  const used=key==='theme'||(interactive&&(key==='interaction.zoom'||key==='interaction.minZoom'&&profile.interaction.zoom))||
   (cut.gallery||cut.mesh?['primary','tertiary','paper','ink']:['primary','secondary','muted',...(cut.mark?['tertiary']:[])]).some(color=>key==='palette.'+theme+'.'+color);
  profileCoverage[used?'applied':'notApplicable'].push(key);
 }
 return {status:'ready',mode:'compiled',id,title,format,theme,profileHash,profileCoverage,themeResolution:c.themeResolution,svg,metrics:{bytes:Buffer.byteLength(svg),sha256:sha(svg)}};
}
function sectionSampler(input,context){
 parseCut(input);
 return {seconds:6,moving:true,sample(phase){
  const {cut,observations}=sectionAt(input,phase);
  const {svg}=renderState(cut,{...context,format:'static-svg'});
  return {svg,observations};
 }};
}
module.exports={renderCut,parseCut,sectionSampler};
