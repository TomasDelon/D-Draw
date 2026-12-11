// A small, script-free SVG document interaction. The drawing remains a scene.
import {el,group,rect,text} from '../engine/src/core.js';
import {svg} from '../render.mjs';

export function revealSVG(scene,{target,show='Show',hide='Hide',theme='light'}={}){
  if(typeof target!=='string'||!/^[A-Za-z_][\w.-]*$/.test(target))throw RangeError('Expected a target ID');
  if(!['light','dark'].includes(theme))throw RangeError('Expected light or dark');
  if(scene.viewBox?.join(' ')!=='0 0 520 300')throw RangeError('Reveal supports the standard illustration stage');
  const on='md-reveal-on',off='md-reveal-off';
  let matches=0;
  function wrap(node){
    if([on,off,'md-show','md-hide'].includes(node.attrs?.id))throw Error('Reserved reveal ID');
    const copy={...node,...(node.attrs?{attrs:{...node.attrs}}:{}),...(node.children?{children:node.children.map(wrap)}:{})};
    if(copy.attrs?.id!==target)return copy;
    matches++;
    copy.attrs.visibility='hidden';
    return group([copy],{id:on});
  }
  const children=scene.children.map(wrap);
  if(matches!==1)throw Error('Reveal needs exactly one target');
  const dark=theme==='dark',ink=dark?'#ededed':'#202020';
  function link(id,x,label,href){
    return el('a',{id,href:'#'+href,tabindex:0,'aria-label':label,cursor:'pointer'},[
      rect(x,310,126,30,{rx:5,fill:ink,'fill-opacity':.045,stroke:ink,'stroke-opacity':.3}),
      el('text',{x:x+63,y:329,fill:ink,stroke:'none','font-family':'system-ui,sans-serif','font-size':12,'text-anchor':'middle','pointer-events':'none'},[text(label)])
    ]);
  }
  children.push(el('style',{},[text('#'+on+':target > * { visibility: visible; } a:focus rect { stroke: #528ebc; stroke-width: 2; stroke-opacity: 1; }')]),
    group([],{id:off}),el('line',{x1:36,x2:484,y1:298,y2:298,stroke:ink,'stroke-opacity':.14}),
    link('md-show',36,show,on),link('md-hide',170,hide,off));
  return svg({...scene,attrs:{...scene.attrs,role:'group'},viewBox:[0,0,520,352],children},{theme});
}
