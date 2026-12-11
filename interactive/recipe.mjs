// Geometry remains in the existing component builders. Interactive options are opt-in.
import {list,figure} from '../catalog.mjs';
import {Tangent,Lens,SphereSection} from '../index.mjs';
export function recipe(id,params,theme){
  const scene=figure(id,params,{theme});
  if(id==='tangent')return Tangent({...params,labels:'auto',stable:true});
  if(id==='lens')return Lens({...params,interactive:true});
  if(id==='sphere-section')return SphereSection({...params,stable:true});
  return scene;
}
export function descriptor(id){
  const result=list().find(x=>x.id===id);
  if(!result)throw RangeError('Unknown figure '+id);
  return result;
}
export function snap(value,p){
  if(p.enum)return p.enum[Math.max(0,Math.min(p.enum.length-1,Math.round(value)))];
  if(!Number.isFinite(value))throw RangeError('Expected finite parameter');
  return Math.min(p.maximum,Math.max(p.minimum,+((p.minimum+Math.round((value-p.minimum)/p.step)*p.step)).toFixed(10)));
}
