// Existing scenes and their component variants share the same renderer.
import {gallery} from './engine/examples/gallery.js';
import {showcase2D} from './engine/examples/showcase-2d.js';
import {showcase3D} from './engine/examples/showcase-3d.js';
import {cardFigures} from './engine/examples/cards.mjs';
import {presets} from './engine/studio/construction-presets.mjs';
import {renderPreview} from './engine/studio/preview.mjs';
import {svg, Tangent, RootsOfUnity, NormalArea, Fourier, TorusCycles, SphereSection, Helix,
  Card, CayleyTable, Translations, Lens, SphereStudy, TriangleStudy, RiemannStudy, SecantStudy, VectorProjectionStudy, BinomialStudy, ParaboloidSectionStudy, LinearMapStudy} from './index.mjs';

const num=(label,value,minimum,maximum,step=.01,type='number')=>({label,type,default:value,minimum,maximum,step});
const int=(label,value,min,max,step=1)=>num(label,value,min,max,step,'integer');
const camera=(a,h)=>({azimuth:num('Azimuth',a,-3.14,3.14),elevation:num('Elevation',h,-1.55,1.55)});
const material=value=>({label:'Material',type:'string',default:value,enum:['shaded','translucent','wireframe','legacy']});
const enumeration=(label,value,values)=>({label,type:'string',default:value,enum:values});
const layout=()=>enumeration('Layout','row',['row','stack']);
const dynamic={
  'triangle-study':[TriangleStudy,{apexX:num('Apex x',1.3,-1.5,5.5,.1),apexY:num('Apex y',2.8,.7,4.5,.1),construction:enumeration('Construction','medians',['medians','altitudes','angles'])}],
  'riemann-study':[RiemannStudy,{n:int('Rectangles',8,2,40),method:enumeration('Rule','midpoint',['left','midpoint','right'])}],
  'secant-study':[SecantStudy,{a:num('Contact x',.7,-2,2,.1),h:num('Increment',.8,.1,2,.1)}],
  'vector-projection-study':[VectorProjectionStudy,{angle:num('Line angle',.32,-1.5,1.5,.02),
    vectorX:num('Vector x',2.5,-3,3,.1),vectorY:num('Vector y',2,-2.5,2.5,.1)}],
  'binomial-study':[BinomialStudy,{n:int('Trials',12,1,24),probability:num('Success probability',.45,0,1,.05),highlight:int('Highlighted outcome',6,0,24)}],
  'paraboloid-section-study':[ParaboloidSectionStudy,{a:num('Slope along x',.8,-1.5,1.5,.05),b:num('Slope along y',.35,-1.5,1.5,.05),c:num('Plane intercept',.75,.2,1.5,.05),layout:layout(),...camera(-2.3,.55)}],
  'linear-map-study':[LinearMapStudy,{a:num('Matrix a',1,-2,2,.1),b:num('Matrix b',.7,-2,2,.1),c:num('Matrix c',.2,-2,2,.1),d:num('Matrix d',1,-2,2,.1),layout:layout()}],
  'sphere-study':[SphereStudy,{height:num('Plane height',.52,-.95,.95),layout:{type:'string',label:'Layout',default:'row',enum:['row','stack']}}],
  tangent:[Tangent,{a:num('Point of tangency',1,-1.75,1.75,.05),labels:{type:'string',label:'Labels',default:'original',enum:['original','auto']}}],
  'roots-unity':[RootsOfUnity,{n:int('Number of roots',6,3,24)}],
  'normal-area':[NormalArea,{lo:num('Lower bound',-1,-3.5,3.5,.05),hi:num('Upper bound',1,-3.5,3.5,.05)}],
  fourier:[Fourier,{order:int('Highest odd harmonic',5,1,31,2)}],
  'torus-cycles':[TorusCycles,{majorRadius:num('Major radius',2,1.5,3,.05),minorRadius:num('Minor radius',.7,.2,1.25,.05),
    meridian:num('Meridian',.85,-3.14,3.14),...camera(-.65,.69)}],
  'sphere-section':[SphereSection,{height:num('Plane height',.38,-.95,.95),...camera(-.8,.35)}],
  helix:[Helix,{turns:num('Turns',2.5,.5,6,.25),pitch:num('Pitch',1,.25,2,.05),...camera(-.75,.23)}],
  'properties-1':[CayleyTable,{n:int('Modulus',3,2,8)}],
  'aristotelian-1':[Translations,{a:int('Horizontal step',1,-9,9),b:int('Vertical step',2,-9,9)}],
  lens:[Lens,{d:num('Distance between centers',1.15,0,2.5,.05)}]
};
const figures=new Map();
function add(item,build) {
  if(figures.has(item.id)) throw new Error('Repeated figure '+item.id);
  const [component,props]=dynamic[item.id]||[];
  const entry={kind:'gallery',props:{},...item};
  if(component) {
    entry.component=component.name;
    entry.kind='component';
    entry.props={...props,...entry.props};
    build=component;
  }
  figures.set(item.id,{entry,build});
}
for (const {id,title,description,category='Reference examples',dimension=2,scene,materialScene,materialDefault} of [...gallery,...showcase2D,...showcase3D]) {
  const props=materialScene&&!['helix','lissajous','orthogonal-projection','frenet'].includes(id)?{material:material(materialDefault)}:{};
  add({id,title,description,category,dimension,props,source:'Gallery'},p=>p.material?materialScene(p.material):scene);
}
add({id:'sphere-study',title:'A sphere and its cross section',description:'Move the plane to see how the disk area changes.',category:'Surfaces',dimension:3,source:'Gallery'});
add({id:'lens',title:'Intersection of two unit disks',description:'Move the centers to compare overlap, tangency and disjoint disks.',category:'Euclidean geometry',dimension:2,source:'Gallery'});
for(const [family,items] of Object.entries(cardFigures)) {
  items.forEach((scene,i)=>add({id:family+'-'+(i+1),kind:'card',title:scene.title,description:family,
    category:'Flashcards',source:'Flashcards',dimension:2},()=>Card(scene)));
}
// New studies reuse the locked gallery palette and original rendering functions.
for(const [id,title,description,category,dimension] of [
 ['triangle-study','Triangle constructions','Medians, altitudes and interior angles of an adjustable triangle.','Euclidean geometry',2],
 ['riemann-study','Riemann rectangles','Left, right and midpoint sums with the original mathematical plot style.','Numerical analysis',2],
 ['secant-study','Secant and tangent','Compare the secant slope with the derivative.','Analysis',2],
 ['vector-projection-study','Projection onto a line','Orthogonal vector decomposition using the exact dot product.','Linear algebra',2],
 ['binomial-study','Binomial probability mass','Adjust the number of trials, probability and highlighted outcome.','Probability',2],
 ['paraboloid-section-study','Inclined plane and paraboloid','The actual intersection and its orthogonal projection onto the xy-plane.','Surfaces',3],
 ['linear-map-study','Linear map of the lattice','Apply a two by two matrix to the same grid and basis.','Linear algebra',2]
])add({id,title,description,category,dimension,source:'Gallery'});
// Kept apart from the default gallery. Only the original named workbench examples
// are exposed. They are not an input format for writing new illustrations.
for(const preset of presets) {
  const id=preset.id==='lens'?'studio-lens':preset.id;
  const props=Object.fromEntries(Object.entries(preset.params).map(([key,p])=>[key,num(p.label,p.value,p.min,p.max,p.step)]));
  add({id,title:preset.title,description:preset.description,category:preset.area,source:'Workbench',props,
    dimension:['torus-slice','sphere-slice','helicoid'].includes(id)?3:2},
    (values,opts)=> renderPreview(preset,opts.theme==='dark'?'dark':'light',values).document);
}

export function list(){return structuredClone([...figures.values()].map(v=>v.entry))}
export function resolveProps(id,props={}) {
  const record=figures.get(id);
  if(!record)throw new RangeError('Unknown figure '+id);
  if(!props||typeof props!=='object'||Array.isArray(props)) throw new TypeError('Expected named props');
  const args={};
  for(const [key,value] of Object.entries(props)) {
    const p=Object.hasOwn(record.entry.props,key)&&record.entry.props[key];
    if(!p)throw new Error('Unknown prop '+key+' for '+id);
    if(p.enum?!p.enum.includes(value):!Number.isFinite(value)||value<p.minimum||value>p.maximum||
      (p.type==='integer'&&(!Number.isInteger(value)||(value-p.minimum)%p.step!==0)))
      throw new RangeError('Invalid value for '+key+'. Expected '+(p.enum?.join(', ')||p.minimum+' to '+p.maximum+(p.step===2?' (odd only)':'')));
    args[key]=value;
  }
  return args;
}
export function figure(id,props={},options={}) {
  const args=resolveProps(id,props);
  return figures.get(id).build(args,options);
}
export function draw(id,props={},options={}) {
  return svg(figure(id,props,options),options);
}
