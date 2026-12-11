import {renderDiagram} from './engine/src/core.js';
import {renderMath} from './engine/src/mathjax.js';

// MathJax scopes the formulae, SVG markers and clipping paths need the same care.
export function inline(markup, prefix) {
  if(typeof prefix!=="string"||!/^[a-zA-Z_][A-Za-z0-9_-]*$/.test(prefix)) throw new Error('Invalid SVG prefix');
  return markup.replace(/\sid="([^"]+)"/g,(_,id)=>' id="'+prefix+'-'+id+'"')
    .replace(/url\(#([^)]+)\)/g,(_,id)=>'url(#'+prefix+'-'+id+')')
    .replace(/\b(href|xlink:href)="#([^"]+)"/g,(_,key,id)=>key+'="#'+prefix+'-'+id+'"')
    .replace(/(aria-labelledby|aria-describedby)="([^"]+)"/g,(_,key,ids)=>key+'="'+ids.split(/\s+/).map(id=>prefix+'-'+id).join(' ')+'"');
}

export function svg(scene,{theme='inherit',prefix,background=true}={}) {
  if(!['light','dark','inherit'].includes(theme)) throw new Error('Expected light, dark or inherit');
  let xml=typeof scene==='string'?scene:renderDiagram(scene,renderMath,{labelPlacementPrecision:3});
  if(theme!=='inherit') {
    const dark=theme==='dark',ink=dark?'#ededed':'#202020',muted=dark?'#a0a0a0':'#737373',paper=dark?'#101010':'#fcfcfc';
    // Resolve CSS custom properties for use outside the browser too.
    xml=xml.replaceAll(/var\(--(ink|muted|figure-bg),[^)]+\)/g,(_,k)=>k==='ink'?ink:k==='muted'?muted:paper)
      .replace(/^<svg /,'<svg color="'+ink+'" ');
    if(background) {
      const box=xml.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
      xml=xml.replace(/^<svg [^>]+>/,s=>s+'<rect x="'+box[0]+'" y="'+box[1]+'" width="'+box[2]+'" height="'+box[3]+'" fill="'+paper+'" stroke="none"/>');
    }
  }
  return prefix?inline(xml,prefix):xml;
}
