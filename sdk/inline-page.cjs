// Build-time output, no runtime code evaluation, frames, object or Blob URLs.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const host=fs.readFileSync(path.join(__dirname,'inline-host.mjs'),'utf8').replace('export function mountInline','function mountInline');
const json=value=>JSON.stringify(value).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
const escape=value=>String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const data=r=>`{svg:${json(r.svg)},css:${json(r.css)},initialize:${r.initializer}}`;
function makeInlineModule(r){return host+'\nconst compiled='+data(r)+';\nexport const inline=Object.freeze(compiled);\nexport const poster=compiled.svg;\nexport function mount(container){return mountInline(container,compiled)}\n'}
function makeInlinePage(entries,{theme='light',title='Math Diagrams',profile}={}){
 const dark=theme==='dark';
 const body=entries.map((r,i)=>`<section><h1>${escape(r.title)}</h1><div id="diagram-${i}" class="diagram">${r.svg}</div></section>`).join('\n');
 // The literal SVGs above provide a visible static fallback even when all JS
 // is disabled. Pass those actual elements to the parser, not a duplicate copy.
 const script=host+'\nwindow.diagrams=[];\n'+entries.map((r,i)=>`{const container=document.getElementById('diagram-${i}');const compiled={svg:new XMLSerializer().serializeToString(container.firstElementChild),css:${json(r.css)},initialize:${r.initializer}};try{const instance=mountInline(container,compiled);window.diagrams.push(instance);if(instance.error)console.warn('Diagram shown statically:',instance.error)}catch(e){console.warn('Diagram shown statically:',e.message)}}`).join('\n')+'\nwindow.addEventListener("pagehide",()=>window.diagrams.forEach(d=>d.destroy()),{once:true});';
 const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(title)}</title><style>:root{color-scheme:${dark?'dark':'light'};background:${profile?.colors.paper??(dark?'#101010':'#fcfcfc')};color:${profile?.colors.ink??(dark?'#e3e9e7':'#223238')}}html,body{margin:0;min-height:100%;background:inherit;color:inherit}main{max-width:850px;margin:32px auto;padding:0 20px}section{margin:0 0 42px}h1{font:normal clamp(23px,3vw,32px)/1.15 ${profile?.fonts.text??'Georgia,serif'};letter-spacing:-.025em;margin:0 0 12px}.diagram{display:block;min-width:0}.diagram>svg{display:block;width:100%;height:auto} @media(max-width:550px){main{margin:20px auto;padding:0 12px}section{margin-bottom:28px}}</style></head><body><main>${body}</main><script>${script.replace(/<\/script/gi,'<\\/script')}</script></body></html>`;
 return {html,metrics:{bytes:Buffer.byteLength(html),sha256:crypto.createHash('sha256').update(html).digest('hex'),diagrams:entries.length}};
}
module.exports={makeInlineModule,makeInlinePage};
