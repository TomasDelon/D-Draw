// Only absolute path coordinates enter the geometry. No SVG markup is retained.
module.exports=function artwork(raw){
 const token=/\s*([MLQCZ]|[-+]?(?:\d+(?:\.\d*)?|\.\d+))/y
 const input=raw.trim(),lines=[]
 let i=0,line,count=0
 function read(){
  token.lastIndex=i
  const m=token.exec(input)
  if(!m)throw SyntaxError('Use absolute M, L, Q, C, Z and decimal coordinates in artwork')
  i=token.lastIndex
  return m[1]
 }
 function coord(){
  const n=Number(read())
  if(!(Math.abs(n)<=1e6))throw RangeError('Each artwork coordinate must be within ±1000000')
  return n
 }
 const point=()=>[coord(),coord(),0]
 while(i<input.length){
  if(++count>128)throw RangeError('Use at most 128 explicit artwork commands')
  const cmd=read()
  if(cmd==='M'){line=[point()];lines.push(line);continue}
  if(!line)throw TypeError('Start each artwork path with M')
  if(cmd==='Z'){line.push(line[0]);line=null;continue}
  if(cmd==='L'){line.push(point());continue}
  if(cmd!=='Q'&&cmd!=='C')throw TypeError('Repeat the path command for each segment')
  const p=line.at(-1),q=point(),r=point(),s=cmd==='C'?point():null
  for(let k=1;k<=32;k++){
   const t=k/32,u=1-t
   line.push(p.map((x,j)=>s?u**3*x+3*t*u*u*q[j]+3*t*t*u*r[j]+t**3*s[j]:u*u*x+2*t*u*q[j]+t*t*r[j]))
  }
 }
 if(!lines.length||lines.some(l=>l.length<2))throw TypeError('Every artwork path needs a segment')
 return {flat:true,lines,artwork:'local-path',closed:lines.length===1&&lines[0][0]===lines[0].at(-1)}
}
