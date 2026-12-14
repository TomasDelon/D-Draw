// Orthographic unit sphere. Keep this function self-contained for offline SVG and Studio.
function galleryScene({azimuth:a,elevation:e,h,magnification,colors,mark},motion={}){
 const {sin,cos,hypot,sqrt,abs,PI}=Math;
 const c=cos(e),d=sin(e),u=cos(a),v=sin(a);
 const f=x=>+x.toFixed(3);
 const {mesh,gold,ink,tertiary}=colors;
 // Screen x, screen y and distance toward the camera, in hundredths of R.
 function project(x,y,z){
  const along=x*u+y*v;
  return [f(100*(y*u-x*v)),f(100*(along*d-z*c)),along*c+z*d];
 }
 const paths=['',''];
 function curve(n,at){
  let last,prior=-1;
  for(let i=0;i<=n;i++){
   const [x,y,z]=at(i/n),point=x+' '+y;
   if(last){
    const layer=Number(last.z+z>=0);
    paths[layer]+=(layer===prior?'':'M'+last.point)+'L'+point;
    prior=layer;
   }
   last={point,z};
  }
 }
 for(let j=1;j<9;j++){
  const phi=(j/9-.5)*PI;
  curve(72,t=>project(cos(phi)*cos(t*2*PI),cos(phi)*sin(t*2*PI),sin(phi)));
 }
 for(let i=0;i<12;i++){
  const theta=i*PI/6;
  curve(36,t=>project(cos(theta)*sin(PI*t),sin(theta)*sin(PI*t),-cos(PI*t)));
 }
 const grid=i=>`<path data-mesh="${i?'front':'back'}" d="${paths[i]}" stroke="${mesh}" opacity="${i?.88:.38}" stroke-width=".6" pointer-events="none"/>`;
 const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>project(1.18*x,1.18*y,0));
 const points=corners.map(([x,y])=>x+','+y).join(' ');
 // The plane boundary is outside the sphere. Where it overlaps the silhouette
 // its depth sign agrees with its depth at z=0. Split once for the entire sweep.
 const edges=['',''];
 corners.forEach(([x,y,z],i)=>{
  const [X,Y,Z]=corners[(i+1)%4];
  const p=x+' '+y,q=X+' '+Y;
  if(z*Z<0){
   const t=z/(z-Z),mid=f(x+t*(X-x))+' '+f(y+t*(Y-y));
   edges[Number(z>0)]+='M'+p+'L'+mid;
   edges[Number(Z>0)]+='M'+mid+'L'+q;
  }else edges[Number(z+Z>=0)]+='M'+p+'L'+q;
 });
 const translate=`<g transform="translate(0 ${f(-100*c*h)})">${motion.height||''}`;
 const r=sqrt(Math.max(0,1-h*h)),b=f(100*abs(d));
 const arc=side=>b?`M-100 0A100 ${b} 0 0 ${side} 100 0`:'M-100 0H100';
 const front=c*d>0?0:1;
 // At a pole the two halves have identical depth. Blend their weights
 // before the near and far halves exchange places.
 const contrast=Math.min(1,abs(c)*3);
 const occupied=[];
 const axes=['x','y','z'].map((id,i)=>{
  const [x,y]=project(+(i===0),+(i===1),+(i===2));
  const distance=occupied.reduce((min,[u,v])=>Math.min(min,hypot(x-u,y-v)),100);
  const opacity=f(Math.max(0,Math.min(1,(hypot(x,y)-14)/18,(distance-22)/16)));
  if(!opacity)return '';
  occupied.push([x,y]);
  return `<g opacity="${opacity}"><path stroke="${ink}" stroke-width=".65" marker-end="url(#tip)" d="M0 0L${f(x*.19)} ${f(y*.19)}"/><use xlink:href="#axis${id}" fill="${ink}" transform="translate(${f(x*.28-2.6)} ${f(y*.28+2)}) scale(.009 -.009)"/></g>`;
 }).join('');
 return `<g xmlns:xlink="http://www.w3.org/1999/xlink" fill="none" stroke-linejoin="round" stroke-linecap="round">
 <g transform="scale(${magnification})">
 <circle r="100" fill="url(#tint)" stroke="${mesh}" stroke-width=".55"/>${grid(0)}
 <g data-plane="">${translate}<polygon points="${points}" fill="${gold}" fill-opacity=".08" stroke="transparent" stroke-width="6"/>
 <path d="${edges[1]}" stroke="${gold}" stroke-width=".7"/>
 <path d="${edges[0]}" stroke="${gold}" stroke-width=".7" stroke-dasharray="2.5 3" opacity=".55"/>
 </g></g>
 <g mask="url(#outside)" pointer-events="none">${translate}<path d="${edges[0]}" stroke="${gold}" stroke-width=".7"/></g></g>
 <g data-plane="">${translate}<g transform="scale(${+r.toFixed(6)})">${motion.radius||''}
 <path d="${arc(1-front)}" stroke="${gold}" stroke-width="${f(2-.45*contrast)}" opacity="${f(1-.33*contrast)}" vector-effect="non-scaling-stroke"/>
 <path d="${arc(front)}" stroke="${gold}" stroke-width="2" vector-effect="non-scaling-stroke"/>
 ${mark?`<path data-radius="" d="M0 0H100" stroke="${tertiary}" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`:''}</g>
 ${motion.point||!r?`<circle data-point="" r="1.8" fill="${gold}" opacity="${r?0:1}">${motion.point||''}</circle>`:''}</g></g>
 ${grid(1)}</g><g transform="translate(-175 119)">${axes}</g></g>`;
}

// Fit both limiting plane heights during orbit. Scaling the root viewBox
// keeps pointer-to-world conversion in the common section controls accurate.
function liveScene(draw){
 const root=document.currentScript.ownerSVGElement;
 return state=>{
  const {azimuth:a,elevation:e}=state;
  const {abs,sin,cos}=Math;
  const extent=100*abs(cos(e))+118*abs(sin(e))*(abs(sin(a))+abs(cos(a)));
  const fit=Math.max(1,extent/154);
  root.setAttribute('viewBox',[-210,-198,420,358].map(n=>n*fit).join(' '));
  root.querySelector('[data-equation]').setAttribute('transform','scale('+fit+')');
  return draw(state);
 };
}

function render(state,format,zoom,timeline){
 const tex=require('./sphere-tex.cjs');
 const {paper,ink,primary,tertiary}=state.colors;
 const dark=paper==='#101010';
 const tint=dark&&primary==='#82b7e5'?'#417ea4':primary;
 state.colors={...state.colors,mesh:primary==='#82b7e5'?'#4d90b5':primary,gold:tertiary==='#e4ae72'?'#ce934e':tertiary};
 state.azimuth=-.8;
 state.elevation=.35;
 const title='Plane section of a sphere';
 const interactive=format==='interactive-svg';
 const scene=galleryScene(state,format==='animated-svg'?timeline(state):undefined);
 const script=interactive?require('./cut-controls.cjs')(state,`(${liveScene})(${galleryScene})`,zoom):'';
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="-210 -198 420 358" color="${ink}" role="${interactive?'group':'img'}"${interactive?' tabindex="0" zoomAndPan="disable" style="touch-action:none;cursor:grab;user-select:none"':''}>
 <title>${title}</title><rect x="-300" y="-300" width="600" height="600" fill="${paper}"/>
 <defs><radialGradient id="tint"><stop stop-color="${tint}" stop-opacity="${dark?.56:.14}"/><stop offset="1" stop-color="${tint}" stop-opacity="${dark?.24:.05}"/></radialGradient>
 <mask id="outside" maskUnits="userSpaceOnUse" x="-200" y="-200" width="400" height="400"><rect x="-200" y="-200" width="400" height="400" fill="white"/><circle r="100" fill="black"/></mask>
 <marker id="tip" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path d="M0 0L5 2.5L0 5Z" fill="${ink}"/></marker>
 ${['x','y','z'].map(id=>`<path id="axis${id}" d="${tex[id]}"/>`).join('')}</defs>
 ${scene}<g data-equation="">${state.mesh?'':`<rect x="-210" y="-198" width="420" height="38" fill="${paper}"/>${tex[state.unit?'1':'R^2']}`}</g>${script}</svg>`;
 return {svg,title,id:'sphere-cut'};
}
module.exports={render};
