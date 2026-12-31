'use strict'
const fs=require('node:fs'),path=require('node:path')
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8')
// The build's preload hint and the browser's carousel share one order.
const featuredExperiments=['scene-salts','lab-glass-spectrum','lab-twin-ripples','scene-membrane','scene-caustic']
// Keep the desktop reading order here so palette checks cover the same nine tiles.
const galleryHighlights=[
 'scene-lorenz','world-gear-pair','caffeine-response',
 'lab-polarization','lab-cardioid-family','lab-critical-angle',
 'lab-equipotential','scene-drop','scene-disk'
]
// Use the very same capital eth on the tab, in Studio and in the masthead.
const mark='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#101010"/><text x="16" y="25" text-anchor="middle" fill="#85e2c3" font-family="Arial,sans-serif" font-weight="700" font-size="26">Ð</text></svg>'
const icon='<link rel="icon" href="data:image/svg+xml,'+encodeURIComponent(mark)+'">'
function atlas(){
 return read('../atlas.html')
  .replace('/*CARDS*/',()=>read('scroll.css')+'\n'+read('cards.css'))
  .replace('/*GESTURES*/',()=>JSON.stringify(read('gestures.css')))
  .replace('/*PROGRAM*/',()=>read('program.js'))
  .replace('/*CONTROLS*/',()=>read('controls.js'))
}
// Both the hosted and file:// editions ship the exact same UI and compiler.
// The hosted edition requests the font independently, while the offline file
// embeds it alongside the vectors and worker.
function typography(out){
 const font=fs.readFileSync(path.join(__dirname,'fonts/inter-latin.woff2'))
 const license=read('fonts/Inter-LICENSE.txt')
 let fontURL='data:font/woff2;base64,'+font.toString('base64')
 if(out){
  fontURL='inter-latin.woff2'
  fs.writeFileSync(path.join(out,fontURL),font)
  fs.writeFileSync(path.join(out,'Inter-LICENSE.txt'),license)
 }
 const face='@font-face{font-family:Inter;src:url("'+fontURL+'") format("woff2");font-style:normal;font-weight:100 900;font-display:swap}'
 return {face,license}
}
function website(template,landing,out){
 const {face,license}=typography(out)
 const defaults=require('../../sdk/profiles.cjs').defaultProfile().palette
 const scripts=['theme','settings','lessons','playground','site'].map(name=>read(name+'.js')).join('\n')
 const styles=['site','lessons','playground'].map(name=>read(name+'.css')).join('\n')
 return template
  .replace('/*SITE_CSS*/',()=>face+'\n'+styles)
  .replace('/*SITE_JS*/',()=>scripts+'\nconst landing='+JSON.stringify(landing)
   +'\nconst featuredExperiments='+JSON.stringify(featuredExperiments)
   +'\nconst galleryHighlights='+JSON.stringify(galleryHighlights))
  .replace('/*APPEARANCE*/null',()=> 'createAppearance('+JSON.stringify(defaults)+')')
  .replace('<title>Ð-Draw</title>',()=>icon+'<title>Ð-Draw</title>')
  .replace('</html>',()=>'</html>\n<!-- Inter font\n'+license+'-->')
}
module.exports={read,atlas,website,typography,icon,featuredExperiments,galleryHighlights}
