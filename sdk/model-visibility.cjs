// Split a primitive at every occluder boundary before rounding to SVG units.
// Both standalone runtimes serialize this function. Depth increases toward the eye.
module.exports=function visibility(depth,meshes,balls,project){
 const spheres=[],triangles=[]
 for(const item of meshes){
  const ball=balls?.[item[0]]
  if(!ball){triangles.push(item);continue}
  const {center:[x,y,z],radius}=ball,p=project(ball.center)
  const r2=project([x+radius,y,z]).reduce((sum,v,i)=>sum+(v-p[i])**2,0)
  spheres.push({p,r2})
 }
 const query=triangles.length?depth(triangles,project,true):null
 function intervals(a,b,arc,host,start,end){
  const spans=query?query(a,b,host,start,end):[]
  for(const {p,r2} of spheres){
   const x=a[0]-p[0],y=a[1]-p[1],z=a[2]-p[2]
   const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2]
   const ends=[0,1],eps=Math.max(r2*1e-7,.0008*Math.sqrt(r2))
   function cut(t){if(t>0&&t<1)ends.push(t)}
   function roots(A,B,C){
    const disc=B*B-A*C
    if(!A||disc<=0)return
    const d=Math.sqrt(disc)
    cut((-B-d)/A);cut((-B+d)/A)
   }
   const shell=arc&&Math.abs(x*x+y*y+z*z-r2)<eps&&Math.abs((x+u)**2+(y+v)**2+(z+w)**2-r2)<eps
   if(shell){if(w)cut(-z/w)}
   else{
    roots(u*u+v*v,x*u+y*v,x*x+y*y-r2)
    roots(u*u+v*v+w*w,x*u+y*v+z*w,x*x+y*y+z*z-r2)
   }
   ends.sort((a,b)=>a-b)
   for(let i=1;i<ends.length;i++){
    const l=ends[i-1],r=ends[i],t=(l+r)/2
    const h2=r2-(x+u*t)**2-(y+v*t)**2
    if(shell?z+w*t< -1e-7:h2>0&&z+w*t<Math.sqrt(h2)-1e-6)spans.push([l,r])
   }
  }
  return spans
 }
 function hidden(p,host){
  const q=project(p)
  return intervals(q,q,true,host,p,p).length>0
 }
 function paths(lines,host){
  const d={front:'',rear:'',runs:[]}, phases=new Map()
  for(const line of lines){
   let last,key,a,prior,run,distance=0
   for(const p of line){
    const b=project(p)
    if(a){
     const length=Math.hypot(b[0]-a[0],b[1]-a[1])
     const spans=intervals(a,b,line.length>2,host,prior,p)
     const xy=t=>+(a[0]+t*(b[0]-a[0])).toFixed(2)+' '+(+(a[1]+t*(b[1]-a[1])).toFixed(2))
     function emit(side,l,r){
      if(r-l<1e-8)return
      const start=xy(l),end=xy(r)
      if(start===end)return
      const join=key===side&&last===start
      const segment=(join?'':'M'+start)+'L'+end
      d[side]+=segment
      if(side==='rear'){
       // SVG restarts dash phase at each subpath.
       if(!join){
        const offset=+((distance+l*length)%8).toFixed(3)
        run=phases.get(offset)
        if(!run){
         run={offset,d:''}
         phases.set(offset,run)
         d.runs.push(run)
        }
       }
       run.d+=segment
      }
      last=end;key=side
     }
     let end=0
     for(const [l,r] of spans.sort((x,y)=>x[0]-y[0])){
      emit('front',end,l)
      emit('rear',Math.max(l,end),r)
      end=Math.max(end,r)
     }
     emit('front',end,1)
     distance+=length
    }
    a=b;prior=p
   }
  }
  return d
 }
 return {paths,hidden}
}
