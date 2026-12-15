// Both renderers serialize these functions into their standalone SVGs.
function labelGlyphs(symbol){
 // BEGIN exponents
 if(symbol.includes('^')){
  const glyphs=[],parts=symbol.split('/'),size=parts.length===1?16:12;
  let width=0;
  parts.forEach((value,i)=>{
   const [body,power]=value.split('^'),[base,index]=body.split('_');
   const main=base.length*size*.8,tail=Math.max(index?.length||0,power?.length||0)*size*.56;
   const y=parts.length===1?0:i?14:-13;
   glyphs.push({text:base,x:-tail/2,y,size});
   if(index)glyphs.push({text:index,x:main/2,y:y+size*.33,size:size*.7});
   if(power)glyphs.push({text:power.replace('-','−'),x:main/2,y:y-size*.53,size:size*.7});
   width=Math.max(width,main+tail);
  });
  if(parts.length===2)glyphs.push({rule:true,x:0,y:0,width:width+4});
  return {glyphs,width:width+4,height:parts.length===2?54:34};
 }
 // END exponents
 const glyphs=[];
 function term(text,y,size){
  const [base,sub]=text.split('_');
  if(!sub){
   glyphs.push({text:base,x:0,y,size});
   return base.length*size*.8;
  }
  const main=base.length*size*.8,small=sub.length*size*.56;
  glyphs.push({text:base,x:-small/2,y,size});
  glyphs.push({text:sub,x:main/2,y:y+size*.33,size:size*.7});
  return main+small;
 }
 const [top,bottom]=symbol.split('/');
 if(!bottom)return {glyphs,width:term(top,0,16),height:29};
 const width=Math.max(term(top,-10,12),term(bottom,10,12))+4;
 glyphs.push({rule:true,x:0,y:0,width});
 return {glyphs,width,height:39};
}

function labelLayout(labels,frames,bounds,scale=1){
 const sides={above:[0,-1],below:[0,1],left:[-1,0],right:[1,0]};
 const placed=frames.map(()=>[]);
 const offsets=Object.create(null);
 // Segment versus expanded rectangle by clipping its two coordinates.
 function crosses([a,b],x,y,w,h){
  let lo=0,hi=1;
  for(const [i,c,r] of [[0,x,w],[1,y,h]]){
   const d=b[i]-a[i];
   if(!d){if(Math.abs(a[i]-c)>r)return false;continue}
   const t=(c-r-a[i])/d,u=(c+r-a[i])/d;
   lo=Math.max(lo,Math.min(t,u));hi=Math.min(hi,Math.max(t,u));
   if(lo>hi)return false;
  }
  return true;
 }
 function hits(mark,x,y,w,h){
  if(mark.segment)return crosses(mark.segment,x,y,w+2,h+2);
  const [cx,cy,r]=mark.circle,dx=Math.abs(x-cx),dy=Math.abs(y-cy);
  const near=Math.hypot(Math.max(0,dx-w),Math.max(0,dy-h));
  return near<=r+2&&(mark.dot||Math.hypot(dx+w,dy+h)>=r-2);
 }
 for(const label of labels){
  const w=(label.width/2+2)*scale,h=(label.height/2+2)*scale;
  let best=Infinity,chosen;
  for(const side of label.side?[label.side]:Object.keys(sides)){
   const [u,v]=sides[side];
   for(const gap of [6,14,24]){
    for(const shift of [0,-13,13,-24,24]){
     const dx=u*(w+gap)+v*shift,dy=v*(h+gap)+u*shift;
     let score=(gap-6)*.07+Math.abs(shift)*.07;
     for(let i=0;i<frames.length;i++){
      const anchor=frames[i].anchors[label.id];
      if(!anchor)continue;
      const x=anchor[0]+dx,y=anchor[1]+dy;
      const [left,top,right,bottom]=bounds;
      score+=40*(Math.max(0,left+w-x,x+w-right)+Math.max(0,top+h-y,y+h-bottom));
      for(const mark of frames[i].marks)if(hits(mark,x,y,w,h))score+=8;
      for(const [a,b,c,d] of placed[i])if(Math.abs(x-a)<w+c&&Math.abs(y-b)<h+d)score+=28;
     }
     score=Math.round(score*1e6);
     if(score<best){best=score;chosen=[dx,dy]}
    }
   }
  }
  offsets[label.id]=chosen;
  frames.forEach(({anchors},i)=>{
   const a=anchors[label.id];
   if(a)placed[i].push([a[0]+chosen[0],a[1]+chosen[1],w,h]);
  });
 }
 return offsets;
}

function readSymbol(value){
 if(typeof value!=='string'||value.length>24||!/^(?:[α-ωΑ-Ω]|√[0-9]+)$/.test(value)&&!/^[a-zA-Z]+=[a-zA-Z0-9]+$/.test(value)&&!/^[A-Za-z0-9]+(?:_[A-Za-z0-9]+)?(?:\^-?[A-Za-z0-9]+)?(?:\/[A-Za-z0-9]+(?:_[A-Za-z0-9]+)?(?:\^-?[A-Za-z0-9]+)?)?$/.test(value))
  throw TypeError('Expected a symbol such as x_1, x^2 or a_1/b');
 return value;
}
module.exports={labelGlyphs,labelLayout,readSymbol};
