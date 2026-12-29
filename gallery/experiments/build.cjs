const fs=require('node:fs'),path=require('node:path')
const sdk=require('../../sdk')
const output=path.resolve(__dirname,'../../output/experiments')
fs.mkdirSync(output,{recursive:true})
const safe=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const changes=process.argv.includes('--changes')
const studies=changes?['queue','route','manometer','spring']:['pulley','manometer','balance','spring']
const cards=studies.map((name,i)=>{
 const source=fs.readFileSync(path.join(__dirname,changes&&i<2?'../rs1':'.',name+'.dd'),'utf8')
 const svg=sdk.generateDiagram(source,{theme:'dark',format:'interactive-svg'}).svg
 fs.writeFileSync(path.join(output,name+'.svg'),svg)
 const title=changes&&i<2?['Cola finita','Prefijo más largo'][i]:['Polea móvil','Manómetro diferencial','Equilibrio de momentos','Respuesta elástica'][i]
 return `<article><iframe title="${title}" sandbox="allow-scripts" srcdoc="${safe('<style>body{margin:0;background:#101214}svg{display:block;width:100%;height:auto}</style>'+svg)}"></iframe><details><summary aria-label="Código de ${title}">&lt;/&gt;</summary><pre>${safe(source)}</pre></details></article>`
})
fs.writeFileSync(path.join(output,changes?'Estados.html':'Mecanica.html'),`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>D Draw · ${changes?'Estados y decisiones':'Mecánica experimental'}</title>
<style>*{box-sizing:border-box}body{margin:0;background:#0a0c0d;color:#c5d5df}main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;padding:8px;max-width:1320px;margin:auto;align-items:start}article{position:relative;border:1px solid #293137;border-radius:14px;background:#101214;overflow:hidden;padding:28px 0 16px}iframe{display:block;width:100%;border:0;aspect-ratio:600/340}summary{cursor:pointer;position:absolute;top:6px;right:8px;padding:6px;color:#acc3d4;font:13px monospace;list-style:none;opacity:0}article:hover summary,details[open] summary,summary:focus-visible{opacity:1}pre{padding:10px;overflow:auto;max-height:286px;font:13px/1.6 monospace;border-top:1px solid #263038} @media(hover:none){summary{opacity:1}} @media(max-width:640px){main{grid-template-columns:1fr}}</style><main>${cards.join('')}</main></html>`)
