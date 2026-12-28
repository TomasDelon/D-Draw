'use strict'
// Distances are negative in the solid. Only sample after composition.
exports.roundedBox=function(width,height,depth,radius){
 const x=width/2,y=height/2,z=depth/2
 if(Math.min(x,y,z)<=0||radius<0||radius>Math.min(x,y,z))
  throw RangeError('Use positive dimensions and radius from zero to half the shortest side')
 return {cost:1,field(a,b,c){
  const u=Math.abs(a)-x+radius,v=Math.abs(b)-y+radius,w=Math.abs(c)-z+radius
  return Math.hypot(Math.max(u,0),Math.max(v,0),Math.max(w,0))+Math.min(0,Math.max(u,v,w))-radius
 }}
}
exports.place=function({cost,field},dx,dy,dz,degrees){
 if(!field||!cost||cost>=32)throw TypeError('Expected an implicit field within the operation budget')
 const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
 return {cost:cost+1,field(x,y,z){
  const u=x-dx,v=y-dy
  return field(c*u+s*v,-s*u+c*v,z-dz)
 }}
}
