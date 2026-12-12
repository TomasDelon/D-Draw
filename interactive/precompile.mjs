// For a bounded set of labels, preserve the exact MathJax metrics and vector
// paths without shipping the typesetter. Continuous geometry still runs live.
import {renderMath} from '../engine/src/mathjax.js';
import {numericSources} from './numeric-compile.mjs';

function keys(scene){
  const result=new Map();
  function visit(n){
    if(n.kind==='math'){
      const display=!!n.display;
      result.set((display?'D':'I')+n.tex,[n.tex,display]);
    }
    if(n.kind==='raw')throw Error('Precompiled labels require unflattened scenes. Use dynamic labels for raw panels.');
    n.children?.forEach(visit);
  }
  visit(scene);
  return result;
}
function grid(props){
  let samples=[{}];
  for(const [k,p] of Object.entries(props)){
    if(p.type==='number')throw Error('Discrete labels require integer or enum parameters');
    const count=p.enum?.length??1+(p.maximum-p.minimum)/p.step;
    if(count*samples.length>128)throw RangeError('Too many combinations to precompile. Use dynamic labels.');
    const values=p.enum??Array.from({length:count},(_,i)=>p.minimum+i*p.step);
    samples=samples.flatMap(prev=>values.map(v=>({...prev,[k]:v})));
  }
  return samples;
}
export function precompileLabels(def,provider,mode){
  if(mode==='dynamic')return new Map();
  if(!['fixed','discrete','numeric'].includes(mode))throw RangeError('Expected dynamic, fixed, discrete or numeric labels');
  const props=def.props??{};
  let labelProps=props;
  if(mode==='discrete'&&def.labelParameters!==undefined){
    if(!Array.isArray(def.labelParameters)||new Set(def.labelParameters).size!==def.labelParameters.length||def.labelParameters.some(k=>!Object.hasOwn(props,k)))throw TypeError('Invalid labelParameters');
    labelProps=Object.fromEntries(def.labelParameters.map(k=>[k,props[k]]));
  }
  const all=new Map(),samples=mode==='discrete'?grid(labelProps):[{}];
  const variants=def.adaptivePreview?[false,true]:[false];
  for(const theme of ['light','dark'])for(const preview of variants){
    const labels=p=>keys(provider.recipe(def.id,p,theme,{preview}));
    if(def.labelSamples!==undefined&&(!Array.isArray(def.labelSamples)||def.labelSamples.length>128))throw TypeError('Invalid labelSamples');
    for(const p of [...samples,...(def.labelSamples??[])])for(const [k,pair] of labels(p))all.set(k,pair);
    // Check common misuse of fixed mode. Authors must still guarantee invariant
    // TeX strings over the full domain. Missing labels always fail explicitly.
    if(mode==='numeric'){
      for(const [k,p] of Object.entries(def.props??{})){
        for(const v of p.enum??[p.minimum,p.minimum+(p.maximum-p.minimum)/2,p.maximum]){
          for(const [key,pair] of labels({[k]:p.type==='integer'?p.minimum+p.step*Math.round((v-p.minimum)/p.step):v}))all.set(key,pair);
        }
      }
    }
    if(mode==='fixed'||(mode==='discrete'&&def.labelParameters!==undefined)){
      for(const sample of samples)for(const [k,p] of Object.entries(props)){
        if(mode==='discrete'&&Object.hasOwn(labelProps,k))continue;
        for(const v of p.enum??[p.minimum,p.maximum]){
          for(const key of labels({...sample,[k]:v}).keys())if(!all.has(key))
            throw Error('Formula changes with '+k+'. Use dynamic labels or declare the label parameter.');
        }
      }
    }
  }
  if(mode==='numeric')return numericSources(def,all);
  const entries=Array.from(all,([key,[tex,display]])=>{
    const math=renderMath(tex,display);
    if(/\sid="/.test(math.svg))throw Error('Use dynamic labels for scoped math IDs.');
    return [key,math];
  });
  const source=`const labels=new Map(${JSON.stringify(entries)});
export function renderMath(tex,display=false){
  const math=labels.get((display?'D':'I')+tex);
  if(!math)throw Error('Unknown precompiled label: '+tex);
  return math;
}
export function createMathRenderer(){throw Error('Use dynamic labels for custom math renderers')}`;
  return new Map([['engine/src/mathjax.js',source]]);
}
