// Apply settings to the recipe's scene before the SVG serializer or retained
// sphere renderer sees it. MathJax outlines and handle coordinates stay intact.
function styleOriginal(provider){
 const {strokeScale,pointScale,dashScale}=design.geometry;
 const tones=paint=>({
  '#528ebc':paint.primary,'#58a398':paint.secondary,
  '#cd9256':paint.tertiary,'#ce934e':paint.tertiary,'#9b86c8':paint.quaternary
 });
 let paint,colors,enabled;
 const recipe=provider.recipe,seen=new WeakSet();
 function style(n){
  // The sphere can carry thousands of cached nodes across pointer events.
  if(seen.has(n))return;
  if(n._liveStatic)seen.add(n);
  if(n.attrs){
   const a=n.attrs={...n.attrs};
   for(const name of ['color','stroke','fill']){
    const previous=a[name],next=colors[previous];
    if(next){a['data-md-tone']=previous;a[name]=next}
   }
   if(a['stroke-width']!=null&&strokeScale!==1)a['stroke-width']*=strokeScale;
   if(a['stroke-dasharray']&&dashScale!==1)a['stroke-dasharray']=a['stroke-dasharray'].split(/\s+/).map(v=>v*dashScale).join(' ');
   if(n.tag==='circle'&&a.r>0&&a.r<=4)a.r*=pointScale;
   if(n.tag==='line'&&a['stroke-opacity']===.18&&paint.grid){a.stroke=paint.grid;a['stroke-opacity']=1}
   if(demo.id==='vector'&&n.tag==='marker')a.markerHeight=a.markerWidth=design.vectors.arrowSize/2;
   if(demo.id==='vector'&&design.vectors.arrowhead==='none')delete a['marker-end'];
  }
  if(n.children)for(const child of n.children)style(child);
 }
 provider.recipe=(id,...args)=>{
  const scene=recipe(id,...args);
  if(paint!==design.original.paint){
   paint=design.original.paint;
   colors=tones(paint);
   enabled=design.original.geometry||Object.keys(paint).length>0;
  }
  if(!enabled)return scene;
  if(id==='secant-limit-direct'&&(design.grid==='never'||design.axes==='never')){
   scene.children=scene.children.filter(n=>{
    if(design.grid==='never'&&n.tag==='line'&&n.attrs['stroke-opacity']===.18)return false;
    if(design.axes==='never'&&(n.tag==='line'&&n.attrs['stroke-opacity']===.55||n.kind==='math'&&(n.tex==='x'||n.tex==='y')))return false;
    return true;
   });
  }
  style(scene);
  return scene;
 };
}
