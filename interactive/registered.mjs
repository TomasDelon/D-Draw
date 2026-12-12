// Trusted Node-only selection. No catalog, gallery, or unrelated recipe
// is loaded by the generated browser entry.
import {descriptor} from './recipe.mjs';
import {figure} from '../catalog.mjs';
import {compileEntry} from './custom.mjs';

const entries={
  'vector-projection-study':{
    module:'../components/studies.mjs',component:'VectorProjectionStudy',options:'projectionOptions',
    labelMode:'discrete',labelParameters:[],
    labelSamples:[
      {vectorX:0,vectorY:0},
      {angle:0,vectorX:2,vectorY:0},
      {angle:0,vectorX:0,vectorY:2}
    ]
  },
  'sphere-section':{
    module:'../components/spatial.mjs',component:'SphereSection',options:'sectionOptions',
    adaptivePreview:true,labelMode:'numeric',
    numericLabels:[{parts:['x^2+y^2=1-h^2,\\quad z=h=',''],
      formats:[{integerDigits:1,decimals:[0,1,2,3,4,5],signed:true}]}]
  }
};
export const selectedRecipes=()=>Object.keys(entries);
export async function compileRegistered(id,{labels}={}){
  if(!Object.hasOwn(entries,id))throw RangeError('No selective recipe for '+id+'; use interactiveSVG for the full catalog');
  const spec=entries[id],entry=descriptor(id);
  const {module,component,options,...settings}=spec;
  const definition={id,title:entry.title,description:entry.description,dimension:entry.dimension,props:entry.props,...settings};
  const source='import {'+component+'} from '+JSON.stringify(module)+';\n'+
    'import {'+options+'} from "./registered-options.mjs";\n'+
    'export default {...'+JSON.stringify(definition)+',build:(p,{preview})=>'+component+'({...p,...'+options+'(preview)})};';
  const virtual='interactive/__selected.mjs';
  return compileEntry(virtual,{labels,sourceOverrides:new Map([[virtual,source]]),
    exportProvider:provider=>({...provider,registered:true,poster:(name,p,theme)=>figure(name,p,{theme})})});
}
