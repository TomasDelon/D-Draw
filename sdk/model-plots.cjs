// Display mappings affect only compiled layers. Observations stay in authored units.
function mapping(points){
 const valid=points.filter(Boolean)
 if(!valid.length)throw RangeError('No solved samples in the response panel')
 function axis(i,r){
  const values=valid.map(p=>p[i]),lo=Math.min(...values),hi=Math.max(...values)
  const map=v=>hi===lo?0:r*(2*(v-lo)/(hi-lo)-1)
  return {map,origin:lo<=0&&hi>=0?map(0):lo>0?-r:r}
 }
 const x=axis(0,1.4),y=axis(1,1)
 const map=p=>[x.map(p[0]),y.map(p[1]),0]
 const lines=[]
 let segment
 for(const p of points){
  if(!p){segment=null;continue}
  if(!segment){segment=[];lines.push(segment)}
  segment.push(map(p))
 }
 return {lines,origin:[x.origin,y.origin],apply(layer){layer.lines=lines;layer.dots=layer.dots.map(map)}}
}
exports.fit=function fit(spec,prepared,state,initial,dynamic){
 const plots=prepared.responses??={}
 for(const names of spec.panels){
  const [name]=names
  if(names.length!==1||!spec.objects[name].reading||!dynamic.has(name))continue
  if(!plots[name]){
   if(spec.panels.filter(view=>view.includes(name)).length!==1)throw TypeError('Give each reading a dedicated panel')
   const plot=plots[name]=mapping(prepared.states.map(row=>row[name].dots[0]))
   for(const row of prepared.states)plot.apply(row[name])
  }
  plots[name].apply(state[name])
  if(initial)plots[name].apply(initial[name])
 }
}
exports.render=function render(prepared,data,design){
 const ink=require('./lab-api.cjs')(design.theme,design.palette[design.theme]).muted
 let body=''
 for(const [name,plot] of Object.entries(prepared.responses)){
  const {cx,center,scale}=data.views.find(v=>v.names.includes(name))
  const xy=([x,y])=>[cx+scale*(x-center[0]),190-scale*(y-center[1])].map(v=>+v.toFixed(2))
  const path=plot.lines.map(ps=>'M'+ps.map(p=>xy(p).join(' ')).join('L')).join('')
  const [x,y]=xy(plot.origin),span=data.width/data.views.length/2-20
  const axes='M'+(cx-span)+' '+y+'H'+(cx+span)+'m-8 -4l8 4 -8 4M'+x+' 358V22m-4 8l4 -8 4 8'
  const style=data.styles[name]
  body+='<g fill="none" stroke-linejoin="round"><path stroke="'+ink+'" stroke-width="1.25" d="'+axes+'"/><path data-object="'+name+'" d="'+path+'" stroke="'+style.color+'" stroke-width="'+style.width+'"/></g>'
  for(const row of prepared.states)row[name].lines=[]
 }
 return body
}
