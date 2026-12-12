import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {compileRecipe} from '../interactive/custom.mjs';
import {compileRegistered} from '../interactive/registered.mjs';
import assert from 'node:assert/strict';

const fixtures=[
  {id:'triangle',title:'Triangle altitudes',hint:'Click a side to reveal or hide its altitude. Drag C to change the triangle.',r:await compileRecipe(new URL('../examples/custom-triangle-reveal.mjs',import.meta.url))},
  {id:'vector',title:'Orthogonal projection',hint:'Drag the blue vector or the direction line. Hover over the residual.',r:await compileRegistered('vector-projection-study')},
  {id:'secant',title:'From secant to tangent',hint:'Drag Q or the orange secant toward P. The green line is the tangent at P.',r:await compileRecipe(new URL('../examples/custom-secant-limit.mjs',import.meta.url))},
  {id:'sphere',title:'Plane section of a sphere',hint:'Drag the edge of the gold cutting plane. Drag the background to rotate the sphere.',r:await compileRegistered('sphere-section')}
];
mkdirSync(new URL('../output/example-page/',import.meta.url),{recursive:true});
mkdirSync(new URL('../docs/alpha7-evidence/',import.meta.url),{recursive:true});
const data=fixtures.map(({r,...f})=>{
  const bytes=Buffer.from(r.svg());
  writeFileSync(new URL('../output/example-page/'+f.id+'.svg',import.meta.url),bytes);
  return {...f,sha256:createHash('sha256').update(bytes).digest('hex'),gzip:gzipSync(bytes,{level:9}).toString('base64')};
});
const out=new URL('../docs/alpha7-evidence/interactive-examples.html',import.meta.url);
const html=`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Math Diagrams · Interactive examples</title>
<style>
*{box-sizing:border-box}
:root{color-scheme:light;--ink:#252525;--muted:#6b6b6b;--line:#dedede;--paper:#fcfcfc}
html{background:var(--paper);color:var(--ink)}
body{margin:0;font:15px/1.55 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
main{width:min(100% - 32px,780px);margin:44px auto 28px}
header{margin-bottom:40px}
.eyebrow{font-size:11px;text-transform:uppercase;letter-spacing:.13em;color:var(--muted);font-weight:600;margin:0 0 8px}
h1{font-size:clamp(25px,4vw,36px);line-height:1.15;letter-spacing:-.04em;margin:0 0 12px;font-weight:650}
p{margin:0;color:var(--muted)}
section{padding:24px 0 28px;border-top:1px solid var(--line)}
h2{font-size:17px;font-weight:600;letter-spacing:-.02em;margin:0 0 5px}
.hint{font-size:13px;margin:0 0 12px}
iframe{display:block;width:100%;aspect-ratio:520 / 300;border:0;background:var(--paper);overflow:hidden}
.failure{font-size:13px;color:#a33;padding:8px 0}
footer{padding-top:16px;border-top:1px solid var(--line);font-size:12px;color:var(--muted)}
@media(max-width:540px){main{margin-top:24px}header{margin-bottom:24px}section{padding:20px 0}}
</style>
</head>
<body>
<main>
<header>
<p class="eyebrow">Math Diagrams / 0.5.0-alpha.7</p>
<h1>Interact with the mathematics.</h1>
<p>Drag, click and explore. Scroll or pinch to zoom. Double-click empty space to fit the view; Escape resets the illustration.</p>
</header>
${fixtures.map((f,i)=>`<section aria-labelledby="heading-${f.id}"><h2 id="heading-${f.id}">${String(i+1).padStart(2,'0')} · ${f.title}</h2><p class="hint" id="hint-${f.id}">${f.hint}</p><iframe id="${f.id}" title="${f.title}" aria-describedby="hint-${f.id}" scrolling="no"></iframe><p class="failure" id="error-${f.id}" hidden></p></section>`).join('\n')}
<footer>Actual Math Diagrams alpha.7 SVG documents with a gallery-only resize bridge. No external assets or network connection required.</footer>
</main>
<script type="application/json" id="svg-data">${JSON.stringify(data)}</script>
<script>
(async()=>{
 const items=JSON.parse(document.getElementById('svg-data').textContent);
 const frames=items.map(item=>document.getElementById(item.id));
 const urls=[];
 // A file: page and its blob: SVG may have opaque, distinct origins.
 // The gallery bridge reports only layout dimensions and a bounded error string.
 function reportFrameSize(){
   const root=document.documentElement;
   const sync=()=>parent.postMessage({type:'math-diagrams:layout',
     box:root.getAttribute('viewBox'),error:root.getAttribute('data-md-error')},'*');
   new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['viewBox','data-md-error']});
   sync();
 }
 addEventListener('message',e=>{
   const frame=frames.find(f=>f.contentWindow===e.source);
   if(!frame||e.data?.type!=='math-diagrams:layout')return;
   const v=typeof e.data.box==='string'?e.data.box.trim().split(/\\s+/).map(Number):[];
   if(v.length===4&&v.every(Number.isFinite)&&v[2]>0&&v[3]>0&&v[2]<=10000&&v[3]<=10000)
     frame.style.aspectRatio=v[2]+' / '+v[3];
   const error=document.getElementById('error-'+frame.id);
   error.hidden=!e.data.error;
   error.textContent=typeof e.data.error==='string'?e.data.error.slice(0,200):'';
 });
 for(const item of items){
   const frame=document.getElementById(item.id),error=document.getElementById('error-'+item.id);
   try{
     const bytes=Uint8Array.from(atob(item.gzip),c=>c.charCodeAt(0));
     const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
     const svg=await new Response(stream).text();
     const end=svg.lastIndexOf('</svg>');
     if(end<0)throw Error('Invalid SVG document');
     const bridge='<scr'+'ipt type="application/ecmascript"><![CDATA[('+reportFrameSize.toString()+')();]]></scr'+'ipt>';
     const url=URL.createObjectURL(new Blob([svg.slice(0,end),bridge,svg.slice(end)],{type:'image/svg+xml'}));urls.push(url);
     frame.src=url;
   }catch(e){
     error.hidden=false;error.textContent='Unable to open the illustration: '+e.message;
   }
 }
 addEventListener('pagehide',e=>{if(!e.persisted)for(const url of urls)URL.revokeObjectURL(url)});
})();
</script>
</body>
</html>`;
writeFileSync(out,html);
assert.equal(readFileSync(out,'utf8'),html);
console.log(JSON.stringify({file:out.pathname,bytes:Buffer.byteLength(html),fixtures:data.map(({id,sha256,gzip})=>({id,sha256,encodedBytes:gzip.length}))},null,2));
