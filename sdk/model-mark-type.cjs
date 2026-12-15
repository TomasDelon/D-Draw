// Fixed local labels use MathJax outlines in standalone SVG and live playback.
module.exports=function markType(text,id){
 const glyphs=require('./mark-tex.cjs')
 if(text==='openParen')text='('
 if(text==='closeParen')text=')'
 if(text==='plusSign')text='+'
 if(text==='minusSign')text='-'
 const [symbol,power]=text.split('^')
 const vector=/^([A-Za-z]?)vec_([A-Za-z])(?:_([A-Za-z0-9]))?$/.exec(symbol)
 const [base,index]=vector?[vector[1]+vector[2],vector[3]]:symbol.split('_')
 let width=0,top=0,bottom=0,paths=''
 function add(key,scale,shift,accent){
  const [w,h,d,path]=glyphs[key]
  paths+='<path transform="translate('+width+' '+shift+') scale('+scale+')" d="'+path+'"/>'
  if(accent)paths+='<path transform="translate('+(width+w*500-245)+' '+(h*1000-430)+')" d="'+glyphs.vec[3]+'"/>'
  width+=w*1000*scale
  top=Math.max(top,h*scale*1000+shift+(accent?290:0))
  bottom=Math.max(bottom,d*scale*1000-shift)
 }
 const symbols=Object.hasOwn(glyphs,base)&&base!=='vec'?[base]:/[+-]/.test(base)?base.match(/epsilon|delta|./g):[...base]
 symbols.forEach((s,i)=>{
  const space=s==='+'||s==='-'?150:0
  width+=space
  add(s,1,0,vector&&i===symbols.length-1)
  width+=space
 })
 const start=width
 for(const s of index||'')add(s,.7,-210,false)
 if(power){
  const end=width
  width=start
  add(power,.7,430,false)
  width=Math.max(width,end)
 }
 return '<g id="dd-mark-'+id+'" fill="currentColor" transform="scale(.023 -.023) translate('+(-width/2)+' '+((bottom-top)/2)+')">'+paths+'</g>'
}
