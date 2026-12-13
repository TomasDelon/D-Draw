// Fixed grammar. Only validated numbers, booleans and profile colors reach the SVG.
const {sha}=require('./json-data.cjs');
const {changedPaths}=require('./profiles.cjs');
const {cutSVG,parseCut}=require('./cut-svg.cjs');
function renderCut(input,c){
 return renderState(parseCut(input),c);
}
function renderState(cut,c){
 const {format,theme,profileHash,profile}=c;
 if(!require('./formats.cjs').sectionFormats.includes(format))throw RangeError('Sections require an SVG format');
 const {svg,id,title}=cutSVG(cut,c);
 const interactive=format==='interactive-svg';
 const profileCoverage={applied:[],notApplicable:[],unsupported:[]};
 for(const key of changedPaths(profile)){
  const used=key==='theme'||(interactive&&key==='interaction.zoom')||
   ['primary','secondary','muted',...(cut.mark?['tertiary']:[])].some(color=>key==='palette.'+theme+'.'+color);
  profileCoverage[used?'applied':'notApplicable'].push(key);
 }
 return {status:'ready',mode:'compiled',id,title,format,theme,profileHash,profileCoverage,themeResolution:c.themeResolution,svg,metrics:{bytes:Buffer.byteLength(svg),sha256:sha(svg)}};
}
function sectionSampler(input,context){
 const cut=parseCut(input);
 const size=+input.match(/\(\s*(-?[.0-9]+)\s*\)/)[1];
 return {seconds:6,moving:true,sample(phase){
  if(!Number.isFinite(phase)||phase<0||phase>1)throw RangeError('Expected phase in [0,1]');
  const h=phase===0||phase===1?cut.h:Math.cos(Math.acos(cut.h)+2*Math.PI*phase);
  const radius=cut.solid==='sphere'?size*Math.sqrt(Math.max(0,1-h*h)):size;
  const {svg}=renderState({...cut,h},{...context,format:'static-svg'});
  return {svg,observations:{height:h*size,radius,area:Math.PI*radius*radius}};
 }};
}
module.exports={renderCut,parseCut,sectionSampler};
