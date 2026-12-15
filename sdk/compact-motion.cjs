// SVG interpolation needs the same command sequence in every keyframe.
// Use integer hundredths so choosing relative coordinates never rounds a point.
module.exports=function compactMotion(svg){
 const number=n=>String(n/100).replace(/^(-?)0\./,'$1.')
 const pair=(x,y)=>number(x)+(y<0?'':' ')+number(y)
 const point=/([ML])(-?\d{1,6}(?:\.\d{1,2})?) (-?\d{1,6}(?:\.\d{1,2})?)/gy
 function parse(d){
  const vertices=[]
  point.lastIndex=0
  while(point.lastIndex<d.length){
   const match=point.exec(d)
   if(!match)return null
   vertices.push([match[1],Math.round(+match[2]*100),Math.round(+match[3]*100)])
  }
  return vertices.length&&vertices[0][0]==='M'?vertices:null
 }
 return svg.replace(/(<animate attributeName="d" values=")([^"]+)"/g,(original,prefix,values)=>{
  if(values.length<256||values.length>1500000)return original
  const frames=values.split(';').map(parse)
  if(frames.some(row=>!row||row.length!==frames[0].length))return original
  const paths=frames.map(()=>'')
  for(let i=0;i<frames[0].length;i++){
   const command=frames[0][i][0]
   let abs=0,rel=0
   const words=frames.map(row=>{
    const [op,x,y]=row[i]
    if(op!==command)return null
    const a=op+pair(x,y)
    const b=op==='L'?'l'+pair(x-row[i-1][1],y-row[i-1][2]):a
    abs+=a.length;rel+=b.length
    return [a,b]
   })
   if(words.includes(null))return original
   const use=rel<abs?1:0
   for(let j=0;j<paths.length;j++)paths[j]+=words[j][use]
  }
  const compact=paths.join(';')
  return compact.length<values.length?prefix+compact+'"':original
 })
}
