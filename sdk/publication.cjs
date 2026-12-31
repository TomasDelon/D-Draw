// Return ordinary partial profiles so illustrations can override a project
// choice and old clients can still inspect the stored settings.
function publicationProfile(mode,width){
 if(width!==undefined){
  if(!Number.isFinite(width)||width<=0)throw RangeError('Expected positive placement width in CSS pixels')
  const profile=publicationProfile(mode)
  const target=(profile.geometry?.strokeScale??1)*640/width
  return {...profile,geometry:{strokeScale:+Math.max(.65,Math.min(1.6,target)).toFixed(4)}}
 }
 if(mode==='screen'||mode==='dark')return {theme:mode==='dark'?'dark':'light'};
 if(!['gray','print'].includes(mode))throw RangeError('Choose screen, dark, print or gray publication');
 const light=mode==='gray'?{
  ink:'#111111',paper:'#ffffff',primary:'#292929',secondary:'#555555',
  tertiary:'#737373',quaternary:'#494949',warning:'#353535',grid:'#dedede',muted:'#888888'
 }:{paper:'#ffffff',ink:'#111111',primary:'#164f83',secondary:'#075b4c',tertiary:'#914806'};
 return {theme:'light',palette:{light},geometry:{strokeScale:1.12}};
}
// Projected sections and equations carry literal colours in their standalone
// programs. Recolour the same constants on both sides of serialization.
function projected(renderer,design,previous=false){
 const palette=design.palette[design.theme];
 const gray=Object.values(palette).every(c=>/^#(..)\1\1$/i.test(c));
 const print=palette.paper==='#ffffff'&&palette.ink==='#111111';
 // A projection's material shades express illumination. Keep these tones
 // intact and rebind the inks used for guides, labels, curves and paper.
 const overrides=new Map();
 if(!gray&&!print){
  if(previous)return renderer;
  const base=require('./palette.cjs').defaults[design.theme];
  const bind=(role,...literals)=>{
   if(base[role]!==palette[role])for(const literal of literals)overrides.set(literal,palette[role]);
  };
  bind('paper','#fcfcfc','#101010');
  bind('ink','#ededed','#202020');
  bind('primary','#438ab1','#447fa5','#528ebc','#326397','#82b7e5','#5598bc','#386e95');
  bind('secondary','#459d94');
  bind('tertiary','#efae61','#a85b10','#ce934e');
  bind('muted','#a0a0a0','#737373','#91b0c5','#406581');
  if(!overrides.size)return renderer;
 }
 function color(c){
  if(overrides.size)return overrides.get(c)??c;
  if(c==='#fcfcfc'||c==='#101010')return palette.paper;
  if(c==='#ededed'||c==='#202020')return palette.ink;
  if(['#efae61','#a85b10','#ce934e'].includes(c))return palette.tertiary;
  if(['#438ab1','#447fa5','#528ebc','#326397','#82b7e5'].includes(c))return palette.primary;
  if(!gray)return c;
  const [r,g,b]=c.slice(1).match(/../g).map(v=>parseInt(v,16));
  return '#'+Math.round(.2126*r+.7152*g+.0722*b).toString(16).padStart(2,'0').repeat(3);
 }
 const paint=result=>({...result,svg:result.svg.replace(/#[a-fA-F0-9]{6}\b/g,color)});
 return {...renderer,render:(...a)=>paint(renderer.render(...a)),sample:t=>paint(renderer.sample(t))};
}
module.exports={publicationProfile,projected};
