// Fixed constructions are recomputed from named inputs on every edit.
const {add,sub,mul,norm,cross,dot}=require('./source/construction-model.js');
function requireGeometry(ok,message){if(!ok)throw RangeError(message)}
function meet(a,b,c,d){
 const u=sub(b,a),v=sub(d,c),det=cross(u,v);
 requireGeometry(Math.abs(det)>1e-10,'Lines must have a unique intersection');
 return add(a,mul(u,cross(sub(c,a),v)/det));
}
function circum(a,b,c){
 const u=sub(b,a),v=sub(c,a),det=2*cross(u,v);
 requireGeometry(Math.abs(det)>1e-10,'A circumcircle requires three noncollinear points');
 const m=dot(u,u),n=dot(v,v);
 return add(a,[(m*v[1]-n*u[1])/det,(n*u[0]-m*v[0])/det]);
}
function intersect(a,r,b,s,side){
 const d=norm(sub(b,a)),tol=16*Number.EPSILON*Math.max(d,r,s);
 requireGeometry(r>0&&s>0&&d>1e-9&&d<=r+s+tol&&d>=Math.abs(r-s)-tol,'Circles must intersect at one or two points');
 requireGeometry(Math.abs(side)===1,'Select circle intersection side 1 or -1');
 const tangent=Math.min(Math.abs(d-r-s),Math.abs(d-Math.abs(r-s)))<=tol;
 const x=(d*d+(r-s)*(r+s))/(2*d),y=tangent?0:side*Math.sqrt(Math.max(0,r*r-x*x));
 const [u,v]=mul(sub(b,a),1/d);
 return add(a,[x*u-y*v,x*v+y*u]);
}
module.exports={meet,circum,intersect};
