const {surfaceScene,radiusAt,solids,profileFor}=require('./surface.cjs');
const number=String.raw`(-?(?:\d+(?:\.\d+)?|\.\d+))`;
const grammar=new RegExp(String.raw`^cut\(\s*(${solids.join('|')})\(\s*${number}\s*\)\s*,\s*(z\s*=\s*)?${number}\s*\)(\.gallery)?(\.radius)?$`);

function sectionSpec(input){
 const match=typeof input==='string' && input.length<=256 && grammar.exec(input);
 if(!match)throw TypeError('Expected cut(solid(R),h) with a supported solid, or cut(sphere(R),z=h) and optional .radius');
 const [,solid,size,plane,height,gallery,mark]=match;
 if(plane&&gallery)throw TypeError('Use one section style');
 if(gallery&&solid!=='sphere')throw TypeError('.gallery requires a sphere');
 const R=Number(size),h=Number(height);
 if(!Number.isFinite(R)||R<=0||Math.abs(h)>R)throw RangeError('Require positive radius R and -R <= h <= R');
 return {kind:'section',solid,radius:R,height:h,mark:Boolean(mark),...(gallery?{gallery:true}:plane&&solid==='sphere'?{mesh:true}:{})};
}
function parseCut(input){
 const {solid,radius,height,mark,gallery,mesh}=sectionSpec(input);
 return {solid,h:height/radius,mark,...(gallery?{gallery:true,unit:radius===1}:mesh?{mesh:true}:{})};
}

// Orthographic camera on a unit solid. This same function runs in the interactive document.
function scene({solid,h,mark,azimuth,elevation,magnification,colors},motion={}){
 const {sin,cos,PI,abs}=Math;
 const f=x=>+x.toFixed(6);
 const {primary,secondary,tertiary,muted}=colors;
 const sphere=solid==='sphere';
 const radius=t=>sphere?Math.sqrt(Math.max(0,1-t*t)):1;
 const dy=t=>f(-100*cos(elevation)*t);
 const point=([x,y])=>[f(100*(-x*sin(azimuth)+y*cos(azimuth))),f(100*sin(elevation)*(x*cos(azimuth)+y*sin(azimuth)))];
 const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>point([1.06*x,1.06*y])).join(' ');
 const b=f(100*abs(sin(elevation)));
 const meridians=[0,PI/2].map(angle=>{
  const [x,y]=point([cos(angle),sin(angle)]);
  return `<circle r="1" transform="matrix(${x} ${y} 0 ${dy(-1)} 0 0)" vector-effect="non-scaling-stroke"/>`;
 }).join('');
 const shell=sphere?`<circle r="100" fill="${primary}" fill-opacity=".06" stroke="${muted}" stroke-width="1.5"/>
 <g fill="none" stroke="${primary}" stroke-opacity=".44" stroke-dasharray="4 4">${meridians}<ellipse rx="100" ry="${b}"/></g>`:
 `<g stroke="${muted}" stroke-width="1.5" fill="${primary}" fill-opacity=".07">
 <path d="M-100 ${dy(1)}V${dy(-1)}M100 ${dy(1)}V${dy(-1)}"/>
 ${[-1,1].map(t=>`<ellipse cy="${dy(t)}" rx="100" ry="${b}"/>`).join('')}</g>`;
 const front=sin(elevation)*cos(elevation)>0?0:1;
 const arc=sweep=>'M-100 0 A100 '+b+' 0 0 '+sweep+' 100 0';
 const ring=b===0?'<path d="M-100 0H100"/>':
  `<ellipse rx="100" ry="${b}" fill="${secondary}" fill-opacity=".15" stroke="none"/>
   <path d="${arc(front)}" vector-effect="non-scaling-stroke"/>
   <path d="${arc(1-front)}" stroke-dasharray="5 ${f(4*Math.min(1,abs(cos(elevation))*4))}" vector-effect="non-scaling-stroke"/>`;
 return `<g transform="scale(${magnification})">${shell}
 <g data-plane="" transform="translate(0 ${dy(h)})">${motion.height||''}
 <polygon points="${corners}" fill="${primary}" fill-opacity=".17" stroke="${primary}" stroke-width="1.4"/>
 <g fill="none" stroke="${secondary}" stroke-width="3" transform="scale(${f(radius(h))})">${motion.radius||''}${ring}
 ${mark?`<path data-radius="" d="M0 0H100" stroke="${tertiary}" vector-effect="non-scaling-stroke"/>`:''}</g>
 ${motion.point||radius(h)===0?`<circle data-point="" r="2" fill="${secondary}" opacity="${radius(h)===0?1:0}">${motion.point||''}</circle>`:''}</g></g>`;
}

// Cluster keys near the poles, where the radius changes fastest with height.
function timeline({h,elevation,solid}){
 const {PI,cos,sin,abs}=Math;
 const phase=Math.acos(h);
 const cycle=2*PI;
 const steps=48;
 const keys=[];
 for(let i=0;i<steps;i++){
  const t=PI/2*(i/steps)**2;
  keys.push(t,PI-PI/2*((steps-i)/steps)**2,PI+t,cycle-PI/2*((steps-i)/steps)**2);
 }
 const offsets=keys.map(t=>(t-phase+cycle)%cycle).filter(t=>t>1e-5&&cycle-t>1e-5).sort((a,b)=>a-b);
 const angles=[0,...offsets,cycle];
 const times=angles.map(t=>+(t/cycle).toFixed(7)).join(';');
 const animate=(type,value)=>`<animateTransform attributeName="transform" type="${type}" dur="6s" repeatCount="indefinite" keyTimes="${times}" values="${angles.map(t=>value(phase+t)).join(';')}"/>`;
 if(solid!=='sphere'&&solid!=='cylinder'){
  const r=t=>solid==='horn'?+radiusAt(solid,cos(t)).toFixed(6):radiusAt(solid,cos(t));
  return {
   point:['hyperboloid','frustum','barrel','waist'].includes(solid)?'':`<animate attributeName="opacity" dur="6s" repeatCount="indefinite" keyTimes="${times}" values="${angles.map(t=>r(t+phase)<1e-8?1:0).join(';')}"/>`,
   height:animate('translate',t=>'0 '+Number((-100*cos(elevation)*cos(t)).toFixed(6))),
   radius:animate('scale',t=>+r(t).toFixed(6))
  };
 }
 return {
  point:solid==='sphere'?`<animate attributeName="opacity" dur="6s" repeatCount="indefinite" keyTimes="${times}" values="${angles.map(t=>abs(sin(t+phase))<1e-8?1:0).join(';')}"/>`:'',
  height:animate('translate',t=>'0 '+Number((-100*cos(elevation)*cos(t)).toFixed(6))),
  radius:solid==='sphere'?animate('scale',t=>+abs(sin(t)).toFixed(6)):''
 };
}

// A subpixel taper that rounds to scale zero must display its point marker.
// Keep sectionAt analytic, independent of the SVG's coordinate precision.
function displayedProfile(profile){
 return (solid,h)=>+profile(solid,h).toFixed(6);
}
function cutSVG(cut,{format,profile,theme}){
 const state={...cut,azimuth:.57,elevation:.37,magnification:1,colors:profile.palette[theme]};
 if(cut.gallery||cut.mesh)return require('./sphere-gallery.cjs').render(state,format,profile.interaction.zoom,timeline);
 const interactive=format==='interactive-svg';
 const title='Horizontal section of a '+cut.solid;
 const original=['sphere','cylinder'].includes(cut.solid);
 const profileFn=profileFor(cut.solid);
 const horn=cut.solid==='horn';
 const draw=original?scene:surfaceScene(horn?displayedProfile(profileFn):profileFn);
 const code=original?scene:`(${surfaceScene})(${horn?'('+displayedProfile+')('+profileFn+')':profileFn})`;
 const script=interactive?require('./cut-controls.cjs')(state,code,profile.interaction.zoom):'';
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-185 -185 370 370" role="${interactive?'group':'img'}"${interactive?' tabindex="0" zoomAndPan="disable" style="touch-action:none;cursor:grab;user-select:none"':''}>
 <title>${title}</title>${draw(state,format==='animated-svg'?timeline(state):undefined)}${script}</svg>`;
 return {svg,title,id:cut.solid+'-cut'};
}
function sectionAt(input,phase){
 if(!Number.isFinite(phase)||phase<0||phase>1)throw RangeError('Expected phase in [0,1]');
 const cut=parseCut(input);
 const size=sectionSpec(input).radius;
 const h=phase===0||phase===1?cut.h:Math.cos(Math.acos(cut.h)+2*Math.PI*phase);
 const radius=size*radiusAt(cut.solid,h);
 return {cut:{...cut,h},observations:{height:h*size,radius,area:Math.PI*radius*radius}};
}
module.exports={cutSVG,parseCut,sectionSpec,sectionAt};
