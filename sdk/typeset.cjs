'use strict'
// Compile once per distinct label. Neither the engine nor TeX runs in the SVG.
const {liteAdaptor,HTMLHandler,TeX,SVG,TeXFont}=require('./mathjax-engine.cjs')
const ad=liteAdaptor(),cache=new Map()
const doc=new HTMLHandler(ad).create('',{
 InputJax:new TeX({packages:['base','ams'],maxBuffer:2048,maxMacros:256}),
 OutputJax:new SVG({font:new TeXFont(),fontCache:'none'})
})
module.exports=function typeset(value){
 const src=String(value).replace(/ε/g,'\\varepsilon ').replace(/→/g,'\\to ').replace(/∅/g,'\\emptyset ')
 if(cache.has(src))return cache.get(src)
 if(!src.trim()||src.length>256||/\\(?:def|let|newcommand|require|href|style|class|cssId|label|ref|tag|includegraphics|unicode|verb|begin|end)\b|[<>]script|[\x00-\x1f]/i.test(src))throw SyntaxError('Unsupported or empty TeX label: '+src)
 const svg=ad.tags(doc.convert(src,{display:false}),'svg')[0]
 if(!svg||ad.tags(svg,'text').length||ad.tags(svg,'g').some(g=>ad.getAttribute(g,'data-mml-node')==='merror'))throw SyntaxError('Invalid TeX label: '+src)
 const [x,y,w,h]=ad.getAttribute(svg,'viewBox').split(/ +/).map(Number)
 if(!(w>0&&w<64000&&h>0&&h<12000))throw RangeError('Invalid TeX label dimensions: '+src)
 const body='<g transform="translate('+(-x-w/2)+' '+(-y-h/2)+')">'+ad.innerHTML(svg)+'</g>'
 const glyph={outline:ad.innerHTML(svg),ascent:-y/1000,depth:(y+h)/1000,width:w/1000,height:h/1000,body,draw:([a,b],size,color,extra='')=>
  '<g '+extra+' color="'+color+'" transform="translate('+a+' '+b+') scale('+size/1000+')">'+body+'</g>'}
 if(cache.size>=256)cache.clear()
 cache.set(src,glyph)
 return glyph
}
