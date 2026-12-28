'use strict'
// A local, read-only handout. Each download is the compiler output itself.
// Only the sandboxed presentation copy gets a responsive viewport.
const fs=require('node:fs')
const path=require('node:path')
const escapeHTML=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const formats=['interactive-svg','static-svg','animated-svg']
function mount(){
 const observer=new IntersectionObserver(entries=>{
  for(const {target:art,isIntersecting} of entries){
   const frame=art.querySelector('iframe')
   if(isIntersecting&&!frame.hasAttribute('src')){
    const xml=new TextDecoder().decode(Uint8Array.from(atob(art.dataset.svg),c=>c.charCodeAt(0)))
    const fit=xml.replace(/<svg\b[^>]*>/,s=>s.replace(/ (width|height)="[^"]*"/g,'').replace('<svg ','<svg width="100%" height="100%" ')+
      '<style>svg:root{width:100%!important;height:100%!important;background:#101010!important}@media(pointer:coarse){svg:root{touch-action:pan-y!important} [data-control],[data-control] *,[data-handle],[data-handle] *,[role=slider],[role=slider] *{touch-action:none!important}}</style>')
    frame.src=URL.createObjectURL(new Blob([fit],{type:'image/svg+xml'}))
   }
   if(!isIntersecting&&frame.hasAttribute('src')){
    URL.revokeObjectURL(frame.src)
    frame.removeAttribute('src')
   }
  }
 },{rootMargin:'480px'})
 for(const art of document.querySelectorAll('article')){
  observer.observe(art)
  const pre=art.querySelector('pre')
  for(const a of art.querySelectorAll('a')){
   a.onclick=()=>{
    if(a.download.endsWith('.dd'))a.href='data:text/plain;charset=utf-8,'+encodeURIComponent(pre.textContent+'\n')
    else a.href='data:image/svg+xml;base64,'+art.dataset.svg
   }
  }
  art.addEventListener('keydown',e=>{
   const d=art.querySelector('details')
   if(e.key==='Escape'&&d.open){d.open=false;d.querySelector('summary').focus()}
  })
 }
}
function compileSheet(entries,{lang='en',title='D Draw'}={}){
 if(!['en','es'].includes(lang)||typeof title!=='string')throw TypeError('Expected en or es and a text title')
 if(!Array.isArray(entries)||!entries.length||entries.length>64)throw RangeError('Choose 1 to 64 D Draw files')
 const code=lang==='es'?'Código':'Source'
 let bytes=0
 const cards=entries.map(({source,title,format='interactive-svg'},index)=>{
  const name=title||'D Draw '+(index+1)
  try{
   if(typeof source!=='string'||!source.trim()||source.length>8192||typeof name!=='string'||name.length>256||!formats.includes(format))
    throw TypeError('Expected a drawing up to 8192 characters and an SVG format')
   const text=source.trim().replace(/\r\n?/g,'\n')
   const {svg}=require('./generation.cjs').generateDiagram(text,{format,theme:'dark'})
   bytes+=Buffer.byteLength(svg)
   if(bytes>32*1024*1024)throw RangeError('Sheet exceeds 32 MiB of SVG. Split it into two sheets.')
   const label=escapeHTML(name)
   const file=escapeHTML(name.replace(/[^\p{L}\p{N} ._-]/gu,'_').slice(0,100))
   return `<article data-svg="${Buffer.from(svg).toString('base64')}"><div><iframe title="${label}" sandbox="allow-scripts"></iframe></div>
<details><summary aria-label="${code} · ${label}" title="${code}">&lt;/&gt;</summary>
<nav><strong>${label}</strong><a href="#" download="${file}.dd">.dd ↓</a><a href="#" download="${file}.svg">SVG ↓</a></nav>
<pre tabindex="0">${escapeHTML(text)}</pre></details></article>`
  }catch(error){throw Error('Drawing '+(index+1)+' ('+name+'): '+error.message)}
 })
 return `<!doctype html><html lang="${lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHTML(title)}</title>
<style>
*{box-sizing:border-box}body{margin:0}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,302px),1fr));align-items:start;gap:12px;max-width:1320px;margin:auto}
article{min-width:0;position:relative;background:#101010;color:#d9e3eb;border:1px solid #2b3034;border-radius:var(--radius,10px);overflow:hidden;font:14px/1.5 var(--font-sans,system-ui)}
article>div{aspect-ratio:1;padding:16px}iframe{display:block;width:100%;height:100%;border:0}summary{position:absolute;right:5px;top:5px;list-style:none;padding:7px;border-radius:6px;cursor:pointer;background:#101010dc;color:#c0ccd4;font:15px/1.3 var(--font-mono,monospace)}
summary::-webkit-details-marker{display:none}@media(hover:hover){article:not(:hover):not(:focus-within) details:not([open]) summary{opacity:0}}
nav{display:flex;align-items:center;padding:11px 16px;gap:12px;border-top:1px solid #293237}strong{margin-right:auto;overflow-wrap:anywhere;font-weight:500}a{color:#91d6c6;text-decoration:none;white-space:nowrap}a:hover{text-decoration:underline}
pre{margin:0;padding:12px 16px;overflow:auto;max-height:250px;background:#0b0e10;color:#c9ddec;font:13px/1.6 var(--font-mono,monospace)}
</style><main>${cards.join('\n')}</main><script>(${mount})()</script>
<!-- MathJax\n${fs.readFileSync(path.join(__dirname,'MathJax-LICENSE.txt'),'utf8')}--></html>\n`
}
function sheetCLI([out,...args]){
 if(!out?.endsWith('.html'))throw Error('Use sheet output.html [--es] first.dd second.dd ...')
 const entries=[]
 let format='interactive-svg',lang='en'
 for(const arg of args){
  if(arg==='--es'){lang='es';continue}
  if(['--interactive','--static','--animated'].includes(arg)){format=arg.slice(2)+'-svg';continue}
  if(!arg.endsWith('.dd')||entries.length>=64||fs.statSync(arg).size>32768)throw Error('Choose up to 64 small .dd files')
  entries.push({source:fs.readFileSync(arg,'utf8'),title:path.basename(arg,'.dd'),format})
 }
 require('./revision-cli.cjs').writeNew(out,compileSheet(entries,{lang,title:path.basename(out,'.html')}))
 console.log(out)
}
module.exports={compileSheet,sheetCLI}
