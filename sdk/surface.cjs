// Unit profiles. The parameter is axial height, from -1 to +1.
function radiusAt(solid,h){
 switch(solid){
  case 'sphere':return Math.sqrt(Math.max(0,1-h*h));
  case 'cylinder':return 1;
  case 'cone':return (1-h)/2;
  case 'bicone':return Math.abs(h);
  case 'paraboloid':return Math.sqrt((1+h)/2);
  case 'hyperboloid':return Math.sqrt((1+h*h)/2);
  default:throw TypeError('Unknown surface');
 }
}

// Closed over one pure function so the exported controls use the same equations.
function surfaceScene(radiusAt){
 return function({solid,h,mark,azimuth,elevation,magnification,colors},motion={}){
  const {sin,cos,abs,PI}=Math;
  const f=n=>+n.toFixed(6);
  const {muted,primary,secondary,tertiary}=colors;
  const height=z=>-100*cos(elevation)*z;
  const aspect=sin(elevation);
  const project=(x,y,z)=>[f(100*(y*cos(azimuth)-x*sin(azimuth))),f(height(z)+100*aspect*(x*cos(azimuth)+y*sin(azimuth)))];
  const radius=t=>radiusAt(solid,t);
  const ellipse=r=>abs(aspect)<.00001?'<path d="M-'+r+' 0H'+r+'"/>':
   '<ellipse rx="'+r+'" ry="'+f(r*abs(aspect))+'"/>';
  // Use radius as the vertical sampling parameter near the paraboloid vertex.
  const steps=solid==='cone'?1:solid==='bicone'?2:32;
  const ribs=Array.from({length:8},(_,j)=>{
   const a=j*PI/4;
   const points=Array.from({length:steps+1},(_,i)=>{
    const z=2*(i/steps)**(solid==='paraboloid'?2:1)-1;
    return project(radius(z)*cos(a),radius(z)*sin(a),z);
   });
   return '<polyline points="'+points.join(' ')+'"/>';
  }).join('');
  const rings=[-1,-.5,0,.5,1].filter(z=>radius(z)>0).map(z=>
   '<g transform="translate(0 '+f(height(z))+')" opacity="'+(abs(z)===1?1:.42)+'">'+ellipse(f(100*radius(z)))+'</g>').join('');
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>project(x*1.06,y*1.06,0)).join(' ');
  const path=ellipse(100).replace('/>',' vector-effect="non-scaling-stroke"/>');
  const line=mark?'<path data-radius="" d="M0 0H100" stroke="'+tertiary+'" vector-effect="non-scaling-stroke"/>':'';
  const point=motion.point||radius(h)===0?'<circle data-point="" r="2" fill="'+secondary+'" opacity="'+(radius(h)===0?1:0)+'">'+(motion.point||'')+'</circle>':'';
  return `<g transform="scale(${magnification})">
 <g stroke="${muted}" fill="none" stroke-width="1.25">${rings}<g opacity=".54">${ribs}</g></g>
 <g data-plane="" transform="translate(0 ${f(height(h))})">${motion.height||''}
 <polygon points="${corners}" fill="${primary}" fill-opacity=".14" stroke="${primary}" stroke-width="1.4"/>
 <g transform="scale(${f(radius(h))})" fill="${secondary}" fill-opacity=".15" stroke="${secondary}" stroke-width="3">${motion.radius||''}${path}${line}</g>${point}</g></g>`;
 };
}
// Existing editable SVGs include the verbatim radiusAt function above.
function polynomialRadius(solid,h){
 switch(solid){
  case 'frustum':return .75-.25*h;
  case 'barrel':return 1-.5*h*h;
  case 'waist':return .5+.5*h*h;
  case 'horn':return ((1-h)/2)**2;
  default:throw TypeError('Unknown profile');
 }
}
const profiles=['frustum','barrel','waist','horn'];
const solids=['sphere','cylinder','cone','bicone','paraboloid','hyperboloid',...profiles];
const profileFor=solid=>profiles.includes(solid)?polynomialRadius:radiusAt;
module.exports={surfaceScene,solids,profileFor,radiusAt:(solid,h)=>profileFor(solid)(solid,h)};
