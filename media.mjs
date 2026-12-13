// Supply a function of time, e.g. t => SphereStudy({height:.9*Math.cos(2*Math.PI*t)}).
import {svg} from './render.mjs';
import {encodeFrames} from './sdk/encode.mjs';
export {png} from './raster.mjs';
export async function animate(frame,{theme='dark',...options}={}) {
  return encodeFrames(async(t,i)=>{
    const scene=await frame(t,i);
    return typeof scene==='string'?scene:svg(scene,{theme});
  },options);
}
