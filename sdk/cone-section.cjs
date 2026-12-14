// Restrict x² + y² − z² to ax + by + cz = d. After a rotation around
// z, the sign of c² − (a²+b²) determines the quadratic form on the plane.
function classifyConeSection(plane){
 if(!Array.isArray(plane)||plane.length!==4||!plane.every(Number.isFinite))
  throw TypeError('Expected four finite plane coefficients');
 const [a,b,c,d]=plane,scale=Math.max(Math.abs(a),Math.abs(b),Math.abs(c));
 if(!scale)throw RangeError('Plane normal must be nonzero');
 const tilt=Math.hypot(a/scale,b/scale),delta=Math.abs(c/scale)-tilt;
 if(Math.abs(delta)<=8*Number.EPSILON)return d===0?'line':'parabola';
 if(delta<0)return d===0?'intersecting-lines':'hyperbola';
 return d===0?'point':tilt===0?'circle':'ellipse';
}
module.exports={classifyConeSection};
