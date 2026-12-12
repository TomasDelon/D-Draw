// Ranges are authored per mathematical quantity. They are bounds of the
// actual recipe domains, not estimates from the current display or presets.
// Each pair applies to one formatted numeric slot in the corresponding term.
const N=(hi=9.99)=>[0,hi], S=(hi=9.99)=>[-hi,hi];
const rangeTable={
 triangle:{x:[N(3.4),N(3.3)],AB:[N(4)],BC:[N(Math.hypot(3.4,3.3))],CA:[N(Math.hypot(3.4,3.3))]},
 vector:{vector:[N(Math.hypot(3,2.5))],direction:[S(1.5*180/Math.PI)],residual:[N(Math.hypot(3,2.5))]},
 secant:{h:[N(1.5)]},sphere:{height:[S(.95)]},
 turn:{angle:[N(180)],proj:[S(1)]},intersections:{distance:[N(4)],intersection:[N(2)]},
 determinant:{v:[S(2),S(2)],w:[S(2),S(2)],area:[S(8)]},
 'complex-square':{z:[S(1),N(1)],w:[S(1),N(1)]},
 'unit-wave':{theta:[N(360)],sample:[S(1)]},'slope-map':{point:[S(2)],derivative:[S(4)]},
 accumulation:{boundary:[N(2*Math.PI)],positive:[N(2)],negative:[N(2)],area:[N(4)]},
 riemann:{n:[N(32)],sum:[S(16/3)]},pythagoras:{a:[N(36)],b:[N(36)],c:[N(72)]},
 'ellipse-foci':{first:[N(9.7)],focus:[N(9.7)]},bezier:{t:[N(1)]},
 'cube-shadow':{view:[S(1),S(1),S(1)],area:[N(Math.sqrt(3))]},
 'cube-section':{cut:[S(3)],slice:[N(3*Math.sqrt(3))]},
 'sphere-point':{xy:[N(1)],height:[S(1)]},helix:{phase:[N(4)],value:[S(1)],path:[S(1.5)]},
 saddle:{point:[S(.75),S(.75)],level:[S(.75**2/2)],slope:[S(.75),S(.75)]},
 'cylinder-path':{angle:[N(2)],a:[N(Math.hypot(3,2*Math.PI))],b:[N(Math.hypot(3,2*Math.PI))]},
 'line-system':{slope:[S(2)],offset:[S(2)],solution:[N(1)]},binomial:{prob:[N(1)],mean:[N(12)],event:[N(1)]},
 interference:{b:[N(1)],sum:[N(2)],time:[S(2)]},'standing-wave':{mode:[N(8)],nodes:[N(9)],phase:[N(2)]},
 damping:{ratio:[N(2)],time:[N(12)],position:[S(1)],velocity:[S(1)]}
};
function quantityRanges(id,k,s,row,col){
 // The native examples have a few additional detail rows and fixed constants.
 if(id==='triangle'){
  if(row===1)return col===0?[N(Math.hypot(3.4,3.3))]:col===2?[N(4)]:col===3?[N(6.6)]:[];
  if(row===2)return [N(180)];
 }
 if(id==='vector'){
  if(row===1)return [S(Math.hypot(3,2.5)),S(Math.hypot(3,2.5))];
  if(row===2)return [N(15.25)];
 }
 if(id==='secant'){
  if(row===0&&col===1)return [null,[.85,2.3]];
  if(row===1)return [N(1.9),N(1.9**2)];
  if(row===2)return col===0?[N(3.45)]:[N(2.3)];
 }
 if(id==='sphere'){
  if(row===0&&col===2)return [N(Math.PI)];
  if(row===1)return [N(col===0?1:2)];
  if(row===2)return [S(2*Math.PI*.95)];
 }
 if(id==='turn'&&s.includes('°'))return [N(180)];
 if(id==='intersections')return s.includes('common point')?[N(2)]:[N(4)];
 if(id==='complex-square'){
  if(s.includes('arg z'))return [S(180)];
  if(s.includes('|z'))return [N(1)];
 }
 return rangeTable[id]?.[k]||[];
}
