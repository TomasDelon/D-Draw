// A recipe is an ordinary JavaScript component with parameter metadata.
// These checks apply identically at poster generation and during live interaction.
import {describeHandles} from './handles.mjs';
import {describeObjects} from './objects.mjs';
export {interactionObject} from './objects.mjs';
export {numberTemplate} from './number-template.mjs';
import {validateClickStep} from './interaction.mjs';
const identifier=/^[A-Za-z_][A-Za-z0-9_-]*$/;
export function parameter(label,value,minimum,maximum,step=.01,type='number'){
  return {label,type,default:value,minimum,maximum,step};
}
export function choice(label,value,values){
  return {label,type:'string',default:value,enum:values};
}
const object=o=>o&&typeof o==='object'&&!Array.isArray(o);
const nonempty=s=>typeof s==='string'&&s.trim().length;
function checkValue(p,v,k){
  if(p.enum?!p.enum.includes(v):!Number.isFinite(v)||v<p.minimum||v>p.maximum||
     (p.type==='integer'&&(!Number.isSafeInteger(v)||(v-p.minimum)%p.step!==0)))
    throw RangeError('Invalid value for '+k+'. Expected '+(p.enum?.join(', ')||p.minimum+' to '+p.maximum));
}
export function customProvider(definition){
  if(!object(definition))throw TypeError('Default export must be a recipe object');
  const {id,title,description='',dimension=2,props={},build,adaptivePreview=false}=definition;
  if(!nonempty(id)||!identifier.test(id)||!nonempty(title)||typeof description!=='string'||
     ![2,3].includes(dimension)||!object(props)||typeof build!=='function'||typeof adaptivePreview!=='boolean')
    throw TypeError('Expected a recipe with id, title, props and build(params, options)');
  const defaults={};
  for(const [k,p] of Object.entries(props)){
    if(!identifier.test(k)||Object.hasOwn(Object.prototype,k)||!object(p)||!nonempty(p.label))throw Error('Invalid parameter '+k);
    if(p.type==='string'){
      if(!Array.isArray(p.enum)||!p.enum.length||!p.enum.every(nonempty)||new Set(p.enum).size!==p.enum.length)
        throw TypeError('Invalid choices for '+k);
    }else{
      if(!['number','integer'].includes(p.type)||p.enum!==undefined||
         ![p.minimum,p.maximum,p.step].every(p.type==='integer'?Number.isSafeInteger:Number.isFinite)||
         !(p.step>0)||p.minimum>=p.maximum||!Number.isFinite(p.maximum-p.minimum)||
         (p.type==='integer'&&(p.maximum-p.minimum)%p.step!==0))throw RangeError('Invalid range or step for '+k);
    }
    checkValue(p,p.default,k);defaults[k]=p.default;
  }
  const clickStep=validateClickStep(definition.clickStep,props);
  function descriptor(name){
    if(name!==id)throw RangeError('Runtime expects '+id);
    return {id,title,description,dimension,props,clickStep};
  }
  function recipe(name,params={},theme='light',{preview=false}={}){
    descriptor(name);
    if(!object(params))throw TypeError('Expected named props');
    for(const [k,v] of Object.entries(params)){
      if(!Object.hasOwn(props,k))throw RangeError('Unknown prop '+k);
      checkValue(props[k],v,k);
    }
    const scene=build({...defaults,...params},{theme,preview:preview&&adaptivePreview});
    if(!scene||!Array.isArray(scene.viewBox)||!Array.isArray(scene.children))throw TypeError('build() must return a diagram scene');
    describeHandles(scene,props);
    describeObjects(scene,props);
    return scene;
  }
  function describe(){
    const scene=recipe(id);
    return {id,title,description,dimension,parameters:structuredClone(props),controls:Object.keys(props),clickStep,
      ...describeHandles(scene),objects:describeObjects(scene,props),adaptivePreview,orbit:!!(dimension===3&&props.azimuth&&props.elevation),
      zoom:true,undo:true,snapshot:true,staticExport:true,timeline:Object.keys(props).length>0};
  }
  return {descriptor,recipe,describe,supportsPreview:()=>adaptivePreview};
}
