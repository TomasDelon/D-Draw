import {readFileSync} from 'node:fs';
import {createInteractiveSVG,packRuntime} from './export.mjs';
export {describeInteractive,revealSVG,normalizeTimeline,sampleTimeline} from './export.mjs';
let runtime;
export function sharedRuntime(){
  return runtime??=readFileSync(new URL('./runtime.js',import.meta.url),'utf8');
}
export function interactiveSVG(id,params={},options={}){
  return createInteractiveSVG(id,params,options,packRuntime(sharedRuntime(),options.runtime));
}
