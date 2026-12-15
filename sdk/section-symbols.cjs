// Label the geometry supplied by the section solver. Serialize this decorator
// with the interactive view so a drag and a direct sample use the same anchors.
exports.decorate=function decorate(base){
 return function(spec,...args){
  const view=base(spec,...args),draw=view.views
  view.views=(state,o,frames)=>{
   const k=view.unitScale
   const round=x=>+x.toFixed(4)
   function element(name,staticAttrs,values){
    let attrs='',motion=''
    for(const [key,read] of Object.entries(values)){
     attrs+=' '+key+'="'+read(o)+'"'
     if(frames)motion+='<animate attributeName="'+key+'" dur="6s" repeatCount="indefinite" keyTimes="'+frames.times+'" values="'+frames.states.map(read).join(';')+'"/>'
    }
    return '<'+name+' '+staticAttrs+attrs+'>'+motion+'</'+name+'>'
   }
   let marks=''
   for(let i=0;i<2;i++){
    const endpoint=spec.solid.kind==='helicoid'
    const visibility=s=>endpoint?s.endpoints?'visible':'hidden':s.radii[i]>0?'visible':'hidden'
    if(endpoint){
     const x=s=>round((s.endpoints?.[i][0]||0)*k),y=s=>round(-(s.endpoints?.[i][1]||0)*k)
     marks+=element('circle','r="3" fill="currentColor"',{cx:x,cy:y,visibility})
     marks+=element('use','href="#dd-mark-section'+i+'"',{x:s=>round(x(s)*1.15),y:s=>round(y(s)*1.15),visibility})
    }else{
     const x=s=>round((i?1:-1)*k*(s.radii[i]||0))
     marks+=element('line','stroke="currentColor" stroke-width="1.5"',{x2:x,visibility})
     marks+=element('use','href="#dd-mark-section'+i+'" y="-15"',{x:s=>round(x(s)*(i?.32:.5)),visibility})
    }
   }
   return draw(state,o,frames)+'<g pointer-events="none" transform="translate('+view.flat+' 180)" color="'+(args[0]==='dark'?'#efae61':'#a85b10')+'">'+marks+'</g>'
  }
  return view
 }
}
exports.defs=spec=>{
 const labels=spec.solid.kind==='helicoid'?['A','B']:['r_1','r_2']
 return '<defs>'+labels.map((label,i)=>require('./model-mark-type.cjs')(label,'section'+i)).join('')+'</defs>'
}
