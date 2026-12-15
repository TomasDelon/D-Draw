// A graph supplies the tangent at its boundary. A force or current supplies
// the shaft, so its tip can be shortened for very short projected lengths.
module.exports=function networkTip(design){
 const {arrowSize,arrowhead}=design.vectors
 if(arrowSize===10&&arrowhead==='open')return
 const n=x=>Math.round(x*100)/100
 return function tip([x,y],[dx,dy],color,shaft){
  const length=Math.hypot(dx,dy)
  if(!length)return ''
  if(arrowhead==='none')return '<g data-tip="none">'+(shaft?shaft(x,y):'')+'</g>'
  const h=Math.min(.7*arrowSize,shaft ? .38*length : Infinity)
  const u=h*dx/length,v=h*dy/length
  const side=k=>n(x-u-k*v)+' '+n(y-v+k*u)
  const filled=arrowhead==='filled'
  const body=shaft?shaft(filled?x-u:x,filled?y-v:y):''
  return body+'<path data-tip="'+arrowhead+'" d="M'+side(.44)+' L'+n(x)+' '+n(y)+' L'+side(-.44)+(filled?'Z':'')+'" fill="'+(filled?color:'none')+'" stroke="'+color+'" stroke-width="'+n((filled ? .65 : 1.3)*design.geometry.strokeScale)+'" stroke-linecap="round" stroke-linejoin="round"/>'
 }
}
