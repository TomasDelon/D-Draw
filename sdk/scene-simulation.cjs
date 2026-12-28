'use strict'
// Compile constant physical parameters once. The player reads ordinary columns.
module.exports=function simulate(row,value,check,spend){
 const numbers=args=>{
  const a=args.map(value)
  check(a.every(Number.isFinite),'Use finite constants for simulation parameters')
  return a
 }
 const [dt,count,gx,gy]=numbers(row.args)
 check(dt>0&&Number.isInteger(count)&&count>=1&&count<=4096,'Use simulate(positiveStep,steps,ax,ay) with 1 to 4096 steps')
 const bodies=new Map(),output=new Map()
 const links=[],springs=[]
 let restitution
 for(const {id,op,args,line,children} of row.children){
  check(!children,'Unexpected block in simulation at '+line)
  if(op==='body'){
   const [x,y,m,r,vx=0,vy=0]=numbers(args)
   check(id&&!bodies.has(id)&&bodies.size<32&&[4,6].includes(args.length)&&m>=0&&r>=0&&(m>0||(!vx&&!vy)),'Use a distinct name=body(x,y,mass,radius[,vx,vy]) at '+line)
   const p=[],v=[]
   bodies.set(id,{x,y,vx,vy,r,w:m?1/m:0,p,v})
   output.set(id,new Map([['p',p],['v',v]]))
  }else if(op==='spring'){
   const [a,b]=args.map(k=>bodies.get(k)),[length,k,damping=0]=numbers(args.slice(2))
   check(!id&&[4,5].includes(args.length)&&a&&b&&a!==b&&a.w+b.w>0&&length>=0&&k>0&&damping>=0,'Use spring(A,B,restLength,stiffness[,damping]) at '+line)
   check(dt*Math.sqrt(k*(a.w+b.w))<1&&dt*damping*(a.w+b.w)<1,'Reduce the step size for this spring')
   springs.push({a,b,length,k,damping})
  }else if(op==='rod'||op==='cable'){
   const [a,b]=args.map(k=>bodies.get(k)),[length]=numbers(args.slice(2))
   check(!id&&args.length===3&&a&&b&&a!==b&&a.w+b.w>0&&length>0,'Expected '+op+'(bodyA,bodyB,length) at '+line)
   const slack=op==='cable',error=Math.hypot(a.x-b.x,a.y-b.y)-length
   check((slack?error:Math.abs(error))<=1e-8*length,'Inconsistent initial '+op+' length at '+line)
   links.push({a,b,length,slack})
  }else if(op==='contacts'){
   check(!id&&restitution===undefined&&args.length===1,'Use one contacts(restitution)')
   ;[restitution]=numbers(args)
   check(restitution>=0&&restitution<=1,'Restitution must lie in [0,1]')
  }else check(false,'Unknown simulation operation at '+line)
 }
 const all=[...bodies.values()],pairs=[]
 check(all.length,'Expected at least one body')
 if(restitution!==undefined)for(const [i,a] of all.entries())for(const b of all.slice(i+1)){
  if(!a.r||!b.r||!a.w&&!b.w)continue
  check(Math.hypot(a.x-b.x,a.y-b.y)>=a.r+b.r-1e-10,'Overlapping initial disks')
  pairs.push([a,b])
 }
 spend(4*all.length*(count+1),count*(all.length+pairs.length+2*springs.length))
 function drift(dt){
  for(const a of all){a.x+=a.vx*dt;a.y+=a.vy*dt}
 }
 function advance(left){
  for(let n=0;left>0;n++){
   check(n<64,'Too many contacts in a step. Reduce the step size')
   let pair,time=left
   if(n)spend(0,all.length+pairs.length)
   for(const [a,b] of pairs){
    const x=b.x-a.x,y=b.y-a.y,u=b.vx-a.vx,v=b.vy-a.vy
    const approach=-(x*u+y*v)
    if(approach<=1e-12)continue
    const gap=Math.max(0,x*x+y*y-(a.r+b.r)**2)
    const disc=approach**2-gap*(u*u+v*v)
    if(disc<=0)continue
    const t=gap/(approach+Math.sqrt(disc))
    if(t<=time){time=t;pair=[a,b]}
   }
   drift(time)
   if(!pair)return
   left-=time
   const [a,b]=pair,x=b.x-a.x,y=b.y-a.y
   const j=(1+restitution)*((a.vx-b.vx)*x+(a.vy-b.vy)*y)/((a.w+b.w)*(x*x+y*y))
   a.vx-=a.w*j*x;a.vy-=a.w*j*y
   b.vx+=b.w*j*x;b.vy+=b.w*j*y
  }
 }
 // Project positions and then radial velocities, conserving pair momentum.
 function constrain(velocity){
  if(!links.length)return
  for(let pass=0;pass<64;pass++){
   spend(0,links.length)
   let changed=false
   for(const {a,b,length,slack} of links){
    const x=b.x-a.x,y=b.y-a.y,r=Math.hypot(x,y)
    if(slack&&r<length*(1-1e-9))continue
    check(r>0,'Degenerate rod. Reduce the step size')
    const nx=x/r,ny=y/r
    const error=velocity?(b.vx-a.vx)*nx+(b.vy-a.vy)*ny:r-length
    if((slack?error:Math.abs(error))<=1e-10*(velocity?1:length))continue
    const d=error/(a.w+b.w)
    if(velocity){
     a.vx+=a.w*d*nx;a.vy+=a.w*d*ny
     b.vx-=b.w*d*nx;b.vy-=b.w*d*ny
    }else{
     a.x+=a.w*d*nx;a.y+=a.w*d*ny
     b.x-=b.w*d*nx;b.y-=b.w*d*ny
    }
    changed=true
   }
   if(!changed)return
  }
  check(false,'Constraint iteration did not converge. Reduce the step size or check lengths')
 }
 function kick(){
  for(const a of all){a.ax=gx;a.ay=gy}
  for(const {a,b,length,k,damping} of springs){
   const x=b.x-a.x,y=b.y-a.y,r=Math.hypot(x,y)
   if(!r&&!length&&!damping)continue
   check(r>0,'Undefined spring direction')
   const speed=((b.vx-a.vx)*x+(b.vy-a.vy)*y)/r
   const force=(k*(r-length)+damping*speed)/r
   a.ax+=a.w*force*x;a.ay+=a.w*force*y
   b.ax-=b.w*force*x;b.ay-=b.w*force*y
  }
  for(const a of all)if(a.w){a.vx+=a.ax*dt/2;a.vy+=a.ay*dt/2}
 }
 function point(x,y){
  check(Number.isFinite(x)&&Number.isFinite(y),'Unstable simulation. Reduce the step size')
  return new Map([['x',x],['y',y]])
 }
 for(let step=0;step<=count;step++){
  if(step){kick();advance(dt);constrain(false);kick()}
  constrain(true)
  if(links.length)for(const [a,b] of pairs)
   check(Math.hypot(a.x-b.x,a.y-b.y)>=a.r+b.r-1e-8,'Constraint conflicts with contact. Reduce the step size')
  for(const a of all){a.p.push(point(a.x,a.y));a.v.push(point(a.vx,a.vy))}
 }
 return output
}
