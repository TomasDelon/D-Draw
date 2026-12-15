function diagram(system){
 const {sign,gain,forward}=system
 if(!forward)throw TypeError('Use loopDiagram on a closed feedback loop')
 const lines=[]
 const path=(...ps)=>lines.push(ps.map(([x,y])=>[x,y,0]))
 const block=y=>path([2,y-.5],[4,y-.5],[4,y+.5],[2,y+.5],[2,y-.5])
 const tip=(x,y,u,v)=>path([x-.19*u-.09*v,y-.19*v+.09*u],[x,y],[x-.19*u+.09*v,y-.19*v-.09*u])
 block(0);block(-2)
 path(...Array.from({length:65},(_,i)=>[.45*Math.cos(i*Math.PI/32),.45*Math.sin(i*Math.PI/32)]))
 path([-1.8,0],[-.45,0]);tip(-.45,0,1,0)
 path([.45,0],[2,0]);tip(2,0,1,0)
 path([4,0],[6,0]);tip(6,0,1,0)
 path([5,0],[5,-2],[4,-2]);tip(4,-2,-1,0)
 path([2,-2],[0,-2],[0,-.45]);tip(0,-.45,0,1)
 path([-.29,.1],[-.07,.1]);path([-.18,-.01],[-.18,.21])
 path([-.05,-.2],[.17,-.2])
 if(sign==='positive')path([.06,-.31],[.06,-.09])
 return {flat:true,lines,sign,gain,forward,caption:{point:[3,0,0],text:forward}}
}
function poles(system){
 const d=system.denominator
 if(!d||d.length<2||d.length>3)throw TypeError('Use poles with a first or second order system')
 if(d.length===2)return {flat:true,dots:true,points:[[-d[0]/d[1],0,0]]}
 const [c,b,a]=d,mid=-b/(2*a),disc=mid*mid-c/a
 if(!Number.isFinite(disc))throw RangeError('Rescale characteristic polynomial')
 const r=Math.sqrt(Math.abs(disc)),far=mid+(mid<0?-r:r)
 return {flat:true,dots:true,points:disc<0?[[mid,r,0],[mid,-r,0]]:[[far,0,0],[far?c/a/far:0,0,0]]}
}
module.exports={diagram,poles}
