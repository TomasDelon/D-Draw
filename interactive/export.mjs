// An interactive SVG is an SVG document, not an HTML app disguised as an image.
// Keep an ordinary vector poster for secure image mode. The script runs only in document mode.
import {list,figure} from '../catalog.mjs';
import {svg} from '../render.mjs';
export {describeInteractive} from './recipe.mjs';
export {revealSVG} from './reveal.mjs';
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function createInteractiveSVG(id,params={},options={},runtime) {
  const {theme='light',controls}=options;
  if(!['light','dark'].includes(theme))throw RangeError('theme must be light or dark');
  const entry=list().find(e=>e.id===id);
  if(!entry)throw RangeError('Unknown figure '+id);
  // Validate inputs through the same recipe that produces the poster.
  const scene=figure(id,params,{theme});
  const names=Object.keys(entry.props).filter(k=>k!=='labels');
  if(controls!==undefined && (!Array.isArray(controls)||new Set(controls).size!==controls.length||controls.some(k=>!names.includes(k))))throw RangeError('Invalid controls');
  if(typeof runtime!=='string'||!runtime.length)throw Error('Missing built interactive runtime. Run npm run build.');
  const poster=svg(scene,{theme,prefix:'poster'});
  const viewBox=poster.match(/viewBox="([^"]+)"/)?.[1]?.split(/\s+/).map(Number);
  if(viewBox?.length!==4||!viewBox.every(Number.isFinite)||viewBox[2]<=0||viewBox[3]<=0)throw Error('Expected valid SVG viewBox');
  const [x,y,w,h]=viewBox;
  const config={version:1,id,params,theme,controls:controls??names,viewBox};
  const source=runtime.replaceAll(']]>',']]]]><![CDATA[>');
  // All user values are XML-escaped inert metadata. Never concatenate them into script code.
  return '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" role="group" aria-label="'+escape(entry.title)+'" viewBox="'+viewBox.join(' ')+'" width="'+w+'" height="'+h+'">'+
    '<title>'+escape(entry.title)+'</title><desc>'+escape(entry.description)+' Interactive controls are available when opened as an SVG document.</desc>'+
    '<metadata id="md-config">'+escape(JSON.stringify(config))+'</metadata>'+
    '<g id="md-poster">'+poster+'</g><script type="application/ecmascript"><![CDATA['+source+']]></script></svg>';
}
