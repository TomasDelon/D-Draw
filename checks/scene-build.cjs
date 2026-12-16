'use strict'
const fs=require('node:fs'),path=require('node:path'),sdk=require('../sdk')
const assert=require('node:assert/strict')
const water=process.argv.includes('--water')
const quartet=process.argv.includes('--quartet')
const studies=quartet?{lorenz:'Lorenz',caustic:'Circular mirror',disk:'Poincaré disk',membrane:'Circular membrane'}:water?{tank:'Recipiente móvil',drop:'Goteo',press:'Prensa hidráulica',flow:'Flujo en una contracción',vessels:'Vasos comunicantes',jet:'Chorro a presión constante',float:'Flotación con carga variable',standing:'Onda estacionaria'}:{fire:'Combustion',salts:'Flame colors'}
const out=path.resolve(__dirname,quartet?'../output/quartet':water?'../output/water':'../output/scenes')
fs.mkdirSync(out,{recursive:true})
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const cards=Object.keys(studies).map(id=>{
 const input=fs.readFileSync(path.resolve(__dirname,'../sdk/examples/scenes/'+id+'.dd'),'utf8')
 let live
 for(const format of ['interactive-svg','animated-svg','static-svg']){
  const revision=sdk.createRevision(input,{format,theme:'dark'})
  const portable=sdk.shareRevision(revision.manifest,revision.artifact)
  const recovered=sdk.recoverRevision(portable)
  assert.equal(recovered.manifest.source.input,input)
  assert.ok(recovered.artifact===revision.artifact)
  if(format==='interactive-svg')live=portable
  const name=id+'-'+format.replace('-svg','.svg')
  fs.writeFileSync(path.join(out,name),portable)
  console.log(name,Buffer.byteLength(portable))
 }
 const title=studies[id]
 return '<section><iframe title="'+title+'" sandbox="allow-scripts" src="data:image/svg+xml;base64,'+Buffer.from(live).toString('base64')+'"></iframe><pre hidden>'+escape(input)+'</pre><button aria-pressed="false" aria-label="'+(water?'Ver código D Draw':'Toggle D Draw source')+'">&lt;/&gt;</button></section>'
})
fs.writeFileSync(path.join(out,'index.html'),`<!doctype html>
<html lang="${water?'es':'en'}"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>D Draw · ${quartet?'Mathematics':water?'Agua':'Flame studies'}</title><style>
body{margin:0}main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;max-width:1280px;margin:auto}
section{position:relative;background:#101113;border-radius:var(--radius,10px);aspect-ratio:640/${quartet?480:water?440:470};overflow:hidden}
iframe{color-scheme:light;background:#101113}iframe,pre{position:absolute;inset:0;border:0;width:100%;height:100%;box-sizing:border-box;margin:0}
pre{overflow:auto;padding:32px 16px 16px;color:#d0e3ed;font:12px/1.6 monospace}
button{position:absolute;top:3px;right:5px;color:#adbec7;background:#101113;border:0;border-radius:5px;cursor:pointer;padding:7px;opacity:0}
section:hover button,button:focus-visible,button[aria-pressed=true]{opacity:1}
@media(hover:none){button{opacity:1}}@media(max-width:600px){main{grid-template-columns:minmax(0,1fr)}}
</style><main>${cards.join('')}</main><script>
for(const b of document.querySelectorAll('button'))b.onclick=()=>{
 const [frame,pre]=b.parentElement.children
 frame.hidden=!frame.hidden
 pre.hidden=!frame.hidden
 b.setAttribute('aria-pressed',String(frame.hidden))
}
</script></html>`)
