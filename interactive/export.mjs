// Preserve an ordinary vector poster for secure image mode. The script runs only in document mode.
import {figure} from '../catalog.mjs';
import {descriptor} from './recipe.mjs';
import {svg} from '../render.mjs';
import {normalizeTimeline,sampleTimeline} from './timeline.mjs';
import {interactionMode,validateClickStep} from './interaction.mjs';
export {normalizeTimeline,sampleTimeline};
export {packRuntime} from './packing.mjs';
export {describeInteractive} from './recipe.mjs';
export {revealSVG} from './reveal.mjs';

const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function script(runtime){
  if(runtime?.href)return '<script href="'+escape(runtime.href)+'" xlink:href="'+escape(runtime.href)+'"></script>';
  if(typeof runtime!=='string'||!runtime.length)throw Error('Missing built interactive runtime. Run npm run build.');
  return '<script type="application/ecmascript"><![CDATA['+runtime.replaceAll(']]>',']]]]><![CDATA[>')+']]></script>';
}
export function createInteractiveSVG(id,params={},options={},runtime,provider){
  const {theme='light',controls}=options;
  if(!['light','dark'].includes(theme))throw RangeError('theme must be light or dark');
  const entry=(provider?.descriptor??descriptor)(id);
  if(!params||typeof params!=='object'||Array.isArray(params))throw TypeError('Expected named props');
  const timeline=normalizeTimeline(options.timeline,entry.props);
  if(timeline)params={...sampleTimeline(timeline,0),...params};
  const scene=provider?(provider.poster??provider.recipe)(id,params,theme):figure(id,params,{theme});
  const registered=!provider||provider.registered;
  const names=Object.keys(entry.props).filter(k=>!registered||k!=='labels');
  const interaction=interactionMode(options.interaction);
  const clickStep=validateClickStep(Object.hasOwn(options,'clickStep')?options.clickStep:entry.clickStep,entry.props);
  if(controls!==undefined && (!Array.isArray(controls)||new Set(controls).size!==controls.length||controls.some(k=>!names.includes(k))))throw RangeError('Invalid controls');
  const poster=svg(scene,{theme,prefix:'poster'});
  const viewBox=poster.match(/viewBox="([^"]+)"/)?.[1]?.split(/\s+/).map(Number);
  if(viewBox?.length!==4||!viewBox.every(Number.isFinite)||viewBox[2]<=0||viewBox[3]<=0)throw Error('Expected valid SVG viewBox');
  const [x,y,w,h]=viewBox;
  const placed=x||y?'<g transform="translate('+x+' '+y+')">'+poster+'</g>':poster;
  // Visual presentation settings are opt-in in a mathematical minimal view.
  const defaults=registered&&interaction==='minimal'?names.filter(k=>!['material','layout'].includes(k)):names;
  const config={version:1,id,params,theme,controls:controls??defaults,viewBox,timeline,interaction,clickStep};
  return '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" role="group" aria-label="'+escape(entry.title)+'" viewBox="'+viewBox.join(' ')+'" width="'+w+'" height="'+h+'">'+
    '<title>'+escape(entry.title)+'</title><desc>'+escape(entry.description)+' Interactive controls are available when opened as an SVG document.</desc>'+
    '<metadata id="md-config">'+escape(JSON.stringify(config))+'</metadata>'+
    '<g id="md-poster">'+placed+'</g>'+script(runtime)+'</svg>';
}
