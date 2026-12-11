// Record real arguments while forwarding every call to the shipped renderer.
export * from '../Math-Diagrams.mjs'
import * as M from '../Math-Diagrams.mjs'
export const calls = new Map()
function wrap(api) {
  const seen={}
  for(const [name,value] of Object.entries(api))seen[name]=typeof value!=='function'?value:(...args)=>{
    const out=value(...args)
    if(!calls.has(name))calls.set(name,[])
    calls.get(name).push({args,out})
    return out
  }
  return seen
}
export const DirectedGraph=(options,draw)=>M.DirectedGraph(options,g=>draw(wrap(g)))
export const Plot2D=(options,draw)=>M.Plot2D(options,g=>draw(wrap(g)))
export const SurfacePlot=(options,fn,draw)=>{
  calls.set('surface',{options,fn})
  return M.SurfacePlot(options,fn,s=>{
    draw(wrap(s))
    calls.set('lines',s.scene.segments)
  })
}
