module.exports=function dependent(G,point,op){
    const [x,y,z]=point,h=(G.hi-G.lo)*1e-5
    if(Math.min(x-G.lo,G.hi-x,y-G.lo,G.hi-y)<h)throw RangeError('Use an interior point')
    const derivative=g=>{
     const l=(z-g(-h))/h,r=(g(h)-z)/h
     if(!Number.isFinite(l+r)||Math.abs(l-r)>.001*Math.max(1,Math.abs(l),Math.abs(r)))throw RangeError('Unresolved derivative')
     return (l+r)/2
    }
    const u=derivative(d=>G.f(x+d,y)),v=derivative(d=>G.f(x,y+d))
    if(op==='gradient')return {value:[u,v],lines:[[[x,y,z],[x+u,y+v,z]]],arrow:true}
    const extent=(G.hi-G.lo)/6
    return {faces:[[[1,1],[-1,1],[-1,-1],[1,-1]].map(([i,j])=>[x+i*extent,y+j*extent,z+(i*u+j*v)*extent])]}
}
