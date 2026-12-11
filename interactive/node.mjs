import {readFileSync} from 'node:fs';
import {createInteractiveSVG} from './export.mjs';
export {describeInteractive,revealSVG} from './export.mjs';
let runtime;
export function interactiveSVG(id,params={},options={}){
  runtime??=readFileSync(new URL('./runtime.js',import.meta.url),'utf8');
  return createInteractiveSVG(id,params,options,runtime);
}
