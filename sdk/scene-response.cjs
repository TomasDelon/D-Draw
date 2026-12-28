'use strict'
// Exact constant-target step for x'' + 2*z*w*x' + w²*(x-target) = 0.
// Shared by random-access queries and the interactive player's event history.
module.exports=function advance(regs,controls,velocity,dt,reduce){
 let active=false
 controls.forEach(({follow,omega,ratio},i)=>{
  if(follow===undefined)return
  const key=-1-i,target=regs[-1-follow],x=regs[key]-target,v=velocity[i]||0
  if(x===0&&v===0)return
  const d=omega*ratio,b=omega*Math.sqrt(1-ratio*ratio)
  const c=Math.cos(b*dt),s=b?Math.sin(b*dt)/b:dt,k=Math.exp(-d*dt)
  const y=k*(x*c+(v+d*x)*s),speed=k*(v*c-(omega*omega*x+d*v)*s)
  const settle=reduce||Math.abs(y)+Math.abs(speed)/omega<1e-8*(controls[follow].hi-controls[follow].lo)
  regs[key]=settle?target:target+y
  velocity[i]=settle?0:speed
  active=true
 })
 return active
}
