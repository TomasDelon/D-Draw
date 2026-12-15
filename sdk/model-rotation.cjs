// SVG has exact rigid rotations. Accept one only when it reproduces every
// corresponding vertex of every sampled frame within projection rounding.
function rotation(paths,seconds){
 if(paths.length<3||paths[0].length<150||paths.some(p=>!/^M[-.\d ]+(L[-.\d ]+)+Z?$/.test(p)))return ''
 function parse(path){
  const coords=path.match(/-?\d+(?:\.\d+)?/g).map(Number)
  const points=[]
  for(let i=0;i<coords.length;i+=2)points.push([coords[i],coords[i+1]])
  return points
 }
 if(paths.at(-1)!==paths[0])return ''
 const spin=fit(paths.map(parse),.02,10,5)
 if(!spin)return ''
 const [cx,cy,turns]=spin
 const pivot=' '+cx+' '+cy
 return '<animateTransform attributeName="transform" type="rotate" from="0'+pivot+'" to="'+turns*360+pivot+'" dur="'+seconds+'s" repeatCount="indefinite"/>'
}

// Frames belong only to the animated export. Keep the portable markup
// function unchanged because other formats embed its source verbatim.
module.exports=function compactRotations(frames,seconds){
 for(const [i,shape] of frames[0].entries()){
  if(shape.tag!=='path'||shape.attrs.fill!=='none'||shape.attrs.transform||shape.text)continue
  const paths=frames.map(row=>row[i].attrs.d)
  if(paths.every(d=>d===paths[0]))continue
  const spin=rotation(paths,seconds)
  if(!spin)continue
  shape.text=spin
  for(const row of frames)row[i].attrs.d=paths[0]
 }
}

function fit(rows,tolerance,minimum,digits){
 const base=rows[0],end=rows.length-1
 if(base.length<8)return null
 const [x,y]=base[0]
 let k=0,diameter=0
 for(const [i,[u,v]] of base.entries()){
  const d=(u-x)**2+(v-y)**2
  if(d>diameter){diameter=d;k=i}
 }
 if(diameter<minimum**2)return ''
 const dx=base[k][0]-x,dy=base[k][1]-y
 let previous=0,sweep=0,best=0,offset=0
 for(let i=1;i<=end;i++){
  const row=rows[i]
  if(row.length!==base.length)return ''
  const a=row[k][0]-row[0][0],b=row[k][1]-row[0][1]
  const angle=Math.atan2(dx*b-dy*a,dx*a+dy*b)
  const step=Math.atan2(Math.sin(angle-previous),Math.cos(angle-previous))
  if(Math.abs(step)>Math.PI/2)return ''
  sweep+=step
  previous=angle
  if(Math.abs(angle)>best){best=Math.abs(angle);offset=i}
 }
 const turns=Math.round(sweep/(2*Math.PI))
 if(!turns||best<Math.PI/2)return ''
 const rate=turns*2*Math.PI/end
 // Average the vertex displacements to suppress two-decimal rounding noise.
 const a=1-Math.cos(rate*offset),b=Math.sin(rate*offset)
 let tx=0,ty=0
 for(let i=0;i<base.length;i++){
  const [u,v]=base[i],[r,s]=rows[offset][i]
  tx+=r-(1-a)*u+b*v
  ty+=s-b*u-(1-a)*v
 }
 const divisor=(a*a+b*b)*base.length
 const cx=+((a*tx-b*ty)/divisor).toFixed(digits),cy=+((b*tx+a*ty)/divisor).toFixed(digits)
 if(!Number.isFinite(cx+cy))return ''
 for(const [j,row] of rows.entries()){
  const c=Math.cos(rate*j),s=Math.sin(rate*j)
  for(let i=0;i<base.length;i++){
   const u=base[i][0]-cx,v=base[i][1]-cy
   const ex=cx+c*u-s*v-row[i][0],ey=cy+s*u+c*v-row[i][1]
   if(!(ex*ex+ey*ey<tolerance**2))return ''
  }
 }
 return [cx,cy,turns]
}

// Restore a visited pose once. Hit testing reads the handle only and
// never needs to expand the rotating outline at the other positions.
function restore(rows,rotations){
 for(const [name,cx,cy,turns] of rotations){
  const first=rows[0][name].lines[0]
  for(let i=1;i<rows.length;i++){
   const layer=rows[i][name]
   Object.defineProperty(layer,'lines',{enumerable:true,configurable:true,get(){
    const a=2*Math.PI*turns*i/(rows.length-1),c=Math.cos(a),s=Math.sin(a)
    const value=[first.map(([x,y])=>[cx+c*(x-cx)-s*(y-cy),cy+s*(x-cx)+c*(y-cy),0])]
    Object.defineProperty(layer,'lines',{value,enumerable:true})
    return value
   }})
  }
 }
 return rows
}
module.exports.pack=function pack(changes,scale){
 const rotations=[]
 for(const [name,layer] of Object.entries(changes[0]||{})){
  if(layer.lines.length!==1||layer.lines[0].length<48||layer.faces.length||layer.dots.length)continue
  const lines=changes.map(row=>row[name]?.lines)
  if(lines.some(l=>l?.length!==1||l[0].some(p=>p[2]!==0)))continue
  const spin=fit(lines.map(l=>l[0]),.00001/scale,.01/scale,12)
  if(!spin)continue
  rotations.push([name,...spin])
  for(const row of changes.slice(1))row[name]={...row[name],lines:undefined}
 }
 return encoded=>rotations.length?'('+restore+')('+encoded+','+JSON.stringify(rotations)+')':encoded
}
