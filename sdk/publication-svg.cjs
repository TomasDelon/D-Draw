// Adapt only a freshly compiled poster. Never alter signed revision bytes.
const {publicationProfile}=require('./publication.cjs')
module.exports=function publicationSVG(source,{width=640,paper='white',mode='print'}={}){
 if(!['white','transparent'].includes(paper)||!['print','gray'].includes(mode))throw TypeError('Choose white or transparent paper and print or gray ink')
 if(!Number.isFinite(width)||width<1||width>16384)throw RangeError('Choose a placement width from 1 to 16384 pixels')
 const profile=publicationProfile(mode,width)
 const {svg}=require('./generation.cjs').generateDiagram(source,{format:'static-svg',profile})
 const root=/^<svg\b[^>]*>/.exec(svg)?.[0]
 const view=/viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(root)
 if(!view||!(+view[1]>0&&+view[2]>0))throw TypeError('Expected a poster with a positive zero-origin viewBox')
 const height=width*view[2]/view[1]
 const header=root.replace(/background(?:-color)?:#[a-fA-F0-9]{6};?/,'').slice(0,-1).replace(/ (?:width|height)="[^"]*"/g,'')+' width="'+width+'" height="'+height+'">'
 // The first complete canvas may follow a title, style, defs or poster wrapper.
 // Keep opaque object fills and the paper inside labels and markers.
 let body=svg.slice(root.length)
 const front=/^(?:(?:\s+|<title>[^<]*<\/title>|<desc>[^<]*<\/desc>|<style>[\s\S]*?<\/style>|<defs>[\s\S]*?<\/defs>|<g id="md-poster">))*/.exec(body)[0]
 const rect=/^<rect\b[^>]*\/>/.exec(body.slice(front.length))?.[0]
 if(rect){
  const attr=name=>new RegExp(' '+name+'="([^"]*)"').exec(rect)?.[1]
  if(+(attr('x')||0)===0&&+(attr('y')||0)===0&&['width','height'].every((name,i)=>attr(name)==='100%'||+attr(name)===+view[i+1])&&/^#(?:ffffff|fcfcfc|fbfbfb)$/i.test(attr('fill')))
   body=front+body.slice(front.length+rect.length)
 }
 return header+(paper==='white'?'<rect width="100%" height="100%" fill="#ffffff"/>':'')+body
}
