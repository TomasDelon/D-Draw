// Geometry remains in the existing component builders. Interactive options are opt-in.
import {list,figure,resolveProps} from '../catalog.mjs';
import {Tangent,Lens,SphereSection,TorusCycles,Helix,TriangleStudy,VectorProjectionStudy,NormalArea,LinearMapStudy} from '../index.mjs';
import {describeHandles} from './handles.mjs';
import {describeObjects} from './objects.mjs';
import {projectionOptions,sectionOptions} from './registered-options.mjs';
export {snap,handlePatch,constrainPatch,describeHandles} from './handles.mjs';
export function recipe(id,params,theme,{preview=false}={}){
  const p=resolveProps(id,params);
  if(id==='tangent')return Tangent({...p,labels:'auto',stable:true});
  if(id==='lens')return Lens({...p,interactive:true});
  if(id==='triangle-study')return TriangleStudy({...p,interactive:true});
  if(id==='vector-projection-study')return VectorProjectionStudy({...p,...projectionOptions()});
  if(id==='normal-area')return NormalArea({...p,interactive:true});
  if(id==='linear-map-study')return LinearMapStudy({...p,interactive:true});
  if(id==='sphere-section')return SphereSection({...p,...sectionOptions(preview)});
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
    ...describeHandles(scene,entry.props),objects:describeObjects(scene,entry.props),
    orbit:!!(entry.dimension===3&&entry.props.azimuth&&entry.props.elevation),
    adaptivePreview:supportsPreview(id),zoom:true,undo:true,snapshot:true,staticExport:true,
    timeline:Object.keys(entry.props).length>0
  };
}
