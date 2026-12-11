// Geometry remains in the existing component builders. Interactive options are opt-in.
import {list,figure,resolveProps} from '../catalog.mjs';
import {Tangent,Lens,SphereSection,TorusCycles,Helix} from '../index.mjs';
export function recipe(id,params,theme,{preview=false}={}){
  const p=resolveProps(id,params);
  if(id==='tangent')return Tangent({...p,labels:'auto',stable:true});
  if(id==='lens')return Lens({...p,interactive:true});
  if(id==='sphere-section')return SphereSection({...p,stable:true,fixedFrame:true,preview});
  if(id==='torus-cycles')return TorusCycles({...p,fixedFrame:true,preview});
  if(id==='helix')return Helix({...p,fixedFrame:true});
  return figure(id,p,{theme});
}
export const supportsPreview=id=>id==='sphere-section'||id==='torus-cycles';
export function descriptor(id){
  const result=list().find(x=>x.id===id);
  if(!result)throw RangeError('Unknown figure '+id);
  return result;
}
// Compact discovery contract for humans, agents and future tool adapters.
export function describeInteractive(id){
  const entry=descriptor(id);
  const params=Object.fromEntries(Object.entries(entry.props).map(([k,p])=>[k,p.default]));
  const scene=recipe(id,params,'light',{preview:true});
  return {
    id:entry.id,title:entry.title,description:entry.description,dimension:entry.dimension,
    parameters:entry.props,controls:Object.keys(entry.props).filter(k=>k!=='labels'),
    handles:(scene.handles??[]).map(h=>h.parameter),
    orbit:!!(entry.dimension===3&&entry.props.azimuth&&entry.props.elevation),
    adaptivePreview:supportsPreview(id),zoom:true,undo:true,snapshot:true,staticExport:true
  };
}
export function snap(value,p){
  if(p.enum)return p.enum[Math.max(0,Math.min(p.enum.length-1,Math.round(value)))];
  if(!Number.isFinite(value))throw RangeError('Expected finite parameter');
  return Math.min(p.maximum,Math.max(p.minimum,+((p.minimum+Math.round((value-p.minimum)/p.step)*p.step)).toFixed(10)));
}
