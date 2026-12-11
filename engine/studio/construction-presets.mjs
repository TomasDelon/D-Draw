// Presets are plain JSON data. They can be edited, saved and re-rendered without executable code.
const styles={
  primary:{color:'accent',width:2.25}, secondary:{color:'second',width:1.8},
  guide:{color:'faint',width:1.1,dash:true}, neutral:{color:'soft',width:1.2},
};
const param=(label,value,min,max,step)=>({label,value,min,max,step});
const axes={axes:true};
const base=(id,title,area,description,params,panels,config={})=>({
  id,title,area,description,styles,params,panels,...config,
});
const cube='x^2+y^2+z^2';
const torus='(x^2+y^2+z^2+1-0.36^2)^2-4*(x^2+y^2)';
export const presets=[
  base('cassini','Cassini ovals','Algebraic curves','A constant product of distances defines the level set. The two lobes meet when b = 1 and form one oval for b > 1.',
    {b:param('Distance parameter b',.94,.65,1.4,.01)},[{...axes,bounds:[-2,2,-1.2,1.2],objects:[
      {id:'locus',type:'implicit',expr:'((x-1)^2+y^2)*((x+1)^2+y^2)-b^4',samples:70,class:'primary'},
      {id:'focus-L',type:'point',at:[-1,0],label:'F₁',tex:'F_1',class:'secondary'},
      {id:'focus-R',type:'point',at:[1,0],label:'F₂',tex:'F_2',class:'secondary'},
    ]}],{animation:{parameter:'b'}}),
  base('gradient','Contours and gradients','Vector calculus','The ellipses are level sets of x² + ay². The arrows show the direction of its gradient (2x, 2ay), perpendicular to the contour through each regular point.',
    {a:param('Anisotropy a',2,.5,3,.1)},[{...axes,bounds:[-2.3,2.3,-1.45,1.45],objects:[
      {type:'field',id:'gradient',u:'2*x',v:'2*a*y',density:13,class:'neutral'},
      {type:'contours',id:'contours',expr:'x^2+a*y^2',levels:[.35,1,2,3.5],class:'primary'},
    ]}],{animation:{parameter:'a'}}),
  base('damped-flow','Trajectories of a damped oscillator','Dynamical systems','Arrows indicate the phase velocity (v, −x − 2cv). Curves integrate that field forward in time from the marked initial states. At c = 0 they close, and with positive damping they spiral inward for c < 1.',
    {c:param('Damping c',.18,0,1.2,.02)},[{...axes,bounds:[-2.2,2.2,-1.6,1.6],objects:[
      {id:'velocity',type:'field',u:'y',v:'-x-2*c*y',density:14,class:'neutral'},
      {id:'orbits',type:'trajectory',u:'y',v:'-x-2*c*y',seeds:[[1.45,0],[-.65,.75]],duration:13,steps:400,showSeeds:true,class:'primary'},
    ]}],{animation:{parameter:'c'}}),
  base('inequality-region','A disk cut by a parabola','Analytic geometry','The highlighted region satisfies both inequalities x² + y² ≤ 1 and y ≥ x² − a. The outlines identify the two individual constraints.',
    {a:param('Parabola offset a',.38,-.6,1.3,.02)},[{...axes,bounds:[-1.45,1.45,-1.3,1.4],objects:[
      {id:'feasible',type:'region',fields:['x^2+y^2-1','x^2-a-y'],operation:'intersection',class:'primary'},
      {id:'circle',type:'circle',center:[0,0],radius:1,class:'neutral'},
      {id:'parabola',type:'function',expr:'x^2-a',class:'secondary'},
    ]}],{animation:{parameter:'a'}}),
  base('rose','A rose in two coordinate systems','Polar coordinates','Read the radius at angle θ on the left. The same sample maps to (r cos θ, r sin θ) on the right, including when r is negative.',
    {angle:param('Angle θ (radians)',.7,0,6.28,.01)},[
      {title:'Radius as a function of angle',...axes,bounds:[-.1,6.5,-1.65,1.65],objects:[
        {id:'radius',type:'function',expr:'cos(3*x)',domain:[0,'2*pi'],class:'primary'},
        {id:'sample',type:'point',at:['angle','cos(3*angle)'],label:'r(θ)',tex:'r(\\theta)',class:'secondary'},
      ]},
      {title:'The same point in the plane',...axes,bounds:[-1.35,1.35,-1.35,1.35],objects:[
        {id:'rose',type:'polar',r:'cos(3*t)',domain:[0,'2*pi'],class:'primary'},
        {id:'ray',type:'arrow',a:[0,0],b:['cos(3*angle)*cos(angle)','cos(3*angle)*sin(angle)'],class:'secondary'},
        {id:'sample',type:'point',at:['cos(3*angle)*cos(angle)','cos(3*angle)*sin(angle)'],class:'secondary'},
      ]}],{animation:{parameter:'angle'}}),
  base('torus-slice','Horizontal sections of a torus','Topology','The surface and plane section use the same implicit polynomial. A regular horizontal slice with |h| < 0.36 has two concentric components.',
    {h:param('Cut height h',.1,-.43,.43,.01)},[
      {title:'Torus and section at height h',objects:[{id:'torus',type:'isosurface',expr:torus,bounds:[-1.55,1.55,-1.55,1.55,-.55,.55],samples:16,closed:true,section:'h',sectionRadii:['1+sqrt(0.36^2-h^2)','1-sqrt(0.36^2-h^2)'],class:'primary'}]},
      {title:'Section in the xy-plane',...axes,bounds:[-1.6,1.6,-1.6,1.6],objects:[
        {id:'outer-section',type:'circle',center:[0,0],radius:'1+sqrt(abs(0.36^2-h^2))',whenNonnegative:'0.36^2-h^2',class:'secondary'},
        {id:'inner-section',type:'circle',center:[0,0],radius:'1-sqrt(abs(0.36^2-h^2))',whenNonnegative:'0.36^2-h^2',class:'secondary'},
      ]}],{animation:{parameter:'h'}}),
  base('sphere-slice','Latitude on the unit sphere','Spherical coordinates','The colatitude φ fixes the plane z = cos φ. Its parallel has radius sin φ, and the longitude λ picks a point on that parallel.',
    {phi:param('Colatitude φ',1.12,.15,2.99,.02),lon:param('Longitude λ',.8,0,6.28,.02)},[
      {title:'The unit sphere',objects:[{id:'sphere',type:'isosurface',expr:cube,level:1,bounds:[-1.08,1.08,-1.08,1.08,-1.08,1.08],samples:15,closed:true,section:'cos(phi)',sectionRadii:['sin(phi)'],class:'primary'}]},
      {title:'Parallel viewed from above',...axes,bounds:[-1.25,1.25,-1.25,1.25],objects:[
        {id:'equator',type:'circle',center:[0,0],radius:1,class:'guide'},
        {id:'parallel',type:'circle',center:[0,0],radius:'sin(phi)',class:'primary'},
        {id:'longitude',type:'arrow',a:[0,0],b:['sin(phi)*cos(lon)','sin(phi)*sin(lon)'],class:'secondary'},
        {id:'P',type:'point',at:['sin(phi)*cos(lon)','sin(phi)*sin(lon)'],label:'P′',class:'secondary'},
      ]}],{animation:{parameter:'phi'}}),
  base('helicoid','Plane sections of a helicoid','Differential geometry','The parameters u and v map to (u cos v, u sin v, v/π). At height h the section is the line segment with direction angle πh.',
    {h:param('Cut height h',.28,-.95,.95,.025)},[
      {title:'Parameterized surface',objects:[{id:'helicoid',type:'parametricSurface',x:'u*cos(v)',y:'u*sin(v)',z:'v/pi',u:[-1,1],v:['-pi','pi'],samples:21,section:'h',class:'primary'}]},
      {title:'Section viewed from above',...axes,bounds:[-1.25,1.25,-1.25,1.25],objects:[
        {id:'section',type:'segment',a:['-cos(pi*h)','-sin(pi*h)'],b:['cos(pi*h)','sin(pi*h)'],class:'secondary'},
      ]}],{animation:{parameter:'h'}}),
  base('lens','The intersection of two disks','Euclidean geometry','The filled lens is the common region. The two marked points solve both boundary equations. Moving the centers can produce a tangent pair or disjoint disks.',
    {d:param('Center separation d',1.15,.35,2.5,.05)},[{bounds:[-1.7,3.8,-1.5,1.5],objects:[
      {id:'A',type:'circle',center:[0,0],radius:1,class:'neutral'},
      {id:'B',type:'circle',center:['d',0],radius:1,class:'neutral'},
      {id:'lens',type:'diskBoolean',a:'A',b:'B',operation:'intersection',class:'primary'},
      {id:'crossings',type:'circleIntersections',a:'A',b:'B',names:['P','Q'],labels:['P','Q'],class:'secondary'},
    ]}],{animation:{parameter:'d'}}),
  base('derivative','A function and its derivative','Differential calculus','The tangent slope on the left equals the height of the derivative curve at the same input. Both are generated by symbolic differentiation of the entered expression.',
    {a:param('Input a',.85,-1.75,1.75,.025)},[
      {title:'Function and tangent',...axes,bounds:[-2.2,2.2,-2.4,2.4],objects:[
        {id:'function',type:'function',exprRef:'f',class:'primary'},
        {id:'tangent',type:'tangent',exprRef:'f',at:'a',domain:['a-1.1','a+1.1'],label:'P',class:'secondary'},
      ]},
      {title:'Derivative',...axes,bounds:[-2.2,2.2,-2.4,4.1],objects:[
        {id:'derivative',type:'derivative',exprRef:'f',class:'secondary'},
        {id:'slope',type:'functionPoint',exprRef:'f',order:1,at:'a',label:'f′(a)',tex:"f'(a)",class:'primary'},
      ]}],{functions:{f:'(x^3-3*x)/2'},animation:{parameter:'a'}}),
  base('asymptote','A translated reciprocal','Real analysis','Each branch ends at its own domain boundary. The dashed vertical line is the excluded input x = a.',
    {a:param('Pole a',.45,-1.25,1.25,.05)},[{...axes,bounds:[-3.2,3.2,-2.3,2.3],objects:[
      {id:'asymptote',type:'segment',a:['a',-2.3],b:['a',2.3],class:'guide'},
      {id:'branches',type:'function',expr:'1/(x-a)',breaks:['a'],class:'primary'},
      {id:'pole',type:'label',at:['a',1.75],text:'x = a',tex:'x=a',class:'neutral'},
    ]}],{animation:{parameter:'a'}}),
  base('triangle','A right triangle with measurements','Synthetic geometry','Named points drive the sides, angle, dimension and brace. Changing the legs updates all attached geometry.',
    {b:param('Base b',3.4,2,5,.1),h:param('Height h',2.15,1,3,.1)},[{bounds:[-1.1,6,-1.1,3.9],objects:[
      {id:'A',type:'point',at:[0,0],label:'A'},{id:'B',type:'point',at:['b',0],label:'B'},
      {id:'C',type:'point',at:['b','h'],label:'C'},
      {id:'triangle',type:'polygon',points:['A','B','C'],class:'primary'},
      {id:'inclination',type:'angle',a:'B',vertex:'A',b:'C',class:'secondary'},
      {id:'base',type:'dimension',a:'A',b:'B',offset:22,class:'neutral'},
      {id:'height',type:'brace',a:'B',b:'C',offset:16,class:'neutral'},
    ]}],{animation:{parameter:'h'}}),
  base('projection-line','Projection onto a moving line','Linear algebra','H is the perpendicular foot of P on the line AB. Rotating the line updates the projection and preserves the right angle at H.',
    {theta:param('Line orientation θ',.35,-.65,.75,.025)},[{...axes,bounds:[-3.1,3.1,-2.3,2.6],objects:[
      {id:'A',type:'point',at:['-2.6*cos(theta)','-2.6*sin(theta)'],class:'neutral'},
      {id:'B',type:'point',at:['2.6*cos(theta)','2.6*sin(theta)'],class:'neutral'},
      {id:'line',type:'segment',a:'A',b:'B',class:'primary'},
      {id:'P',type:'point',at:[.65,1.65],label:'P',class:'secondary'},
      {id:'H',type:'projection',point:'P',a:'A',b:'B',label:'H',class:'secondary'},
      {id:'normal',type:'segment',a:'H',b:'P',class:'guide'},
      {id:'right-angle',type:'angle',a:'B',vertex:'H',b:'P',radius:16,class:'neutral'},
    ]}],{animation:{parameter:'theta'}}),
  base('parity','An automaton for even parity','Formal languages','The double circle accepts words containing an even number of ones. A zero preserves the current state, and a one toggles it.',
    {},[{bounds:[-1,2.8,-1,1],objects:[{
      type:'graph',id:'automaton',layout:'layered',nodes:['E','O'],initial:'E',accept:['E'],selected:['E'],
      edges:[['E','E','0'],['E','O','1'],['O','E','1'],['O','O','0']],
    }]}]),
  base('parse-tree','An expression tree','Discrete structures','The root operation is multiplication. Its two children encode an addition and its right-hand factor. The leaf order and parent-child edges determine the layout.',
    {},[{objects:[{type:'graph',id:'syntax',layout:'tree',nodes:['root','sum','z','x','y'],
      root:'root',labels:{root:'×',sum:'+'},directed:false,edges:[['root','sum'],['root','z'],['sum','x'],['sum','y']],
    }]}]),
  base('euler','A bipartite graph','Graph theory','K₃,₃ connects each of three vertices in one part to all three vertices in the other. Crossings in this circular drawing are not additional vertices.',
    {},[{objects:[{id:'graph',type:'graph',layout:'circle',nodes:['a','1','b','2','c','3'],directed:false,selected:['a','b','c'],
      edges:[['a','1'],['a','2'],['a','3'],['b','1'],['b','2'],['b','3'],['c','1'],['c','2'],['c','3']],
    }]}]),
];
