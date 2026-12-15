'use strict'

// A bar's identity is its initial index. Equal heights can have distinct origins.
function trace(kind, values, split, seed) {
  const size=values.length
  if(size<2||size>16||!values.every(v=>Number.isFinite(v)&&v>0))throw Error('Use 2–16 positive heights')
  const ids=values.map((_,i)=>i)
  const frames=[]
  const row=(items,y)=>items.forEach((id,i)=>{positions[id]=[i-(items.length-1)/2,y]})
  const positions=[]
  const save=()=>frames.push(positions.slice())
  if(kind==='merge'){
    if(!Number.isInteger(split)||split<=0||split>=size)throw Error('Choose a split inside the input')
    const left=ids.slice(0,split),right=ids.slice(split)
    for(const run of [left,right])if(run.some((id,i)=>i&&values[id]<values[id-1]))throw Error('Expected sorted runs')
    ids.forEach(i=>{positions[i]=[i-(size-1)/2+(i<split?-.45:.45),0]})
    save()
    for(let i=0;i<size;i++){
      const run=!right.length||(left.length&&values[left[0]]<=values[right[0]])?left:right
      positions[run.shift()]=[i-(size-1)/2,1]
      save()
    }
  }else if(kind==='shuffle'){
    // Reproducible Fisher–Yates demonstration. Rejection avoids modulo bias.
    if(!Number.isInteger(seed)||seed<0||seed>=2**32)throw Error('Expected a 32-bit seed')
    row(ids,.5)
    save()
    for(let i=size-1;i>0;i--){
      const n=i+1
      do{seed=(Math.imul(seed,1664525)+1013904223)>>>0}while(seed>=Math.floor(2**32/n)*n)
      const j=seed%n
      ;[ids[i],ids[j]]=[ids[j],ids[i]]
      row(ids,.5)
      save()
    }
  }else throw Error('Expected merge or shuffle')
  return frames
}

function render(kind,values,split,seed){
  const frames=trace(kind,values,split,seed)
  const step=Math.min(48,418/(values.length+1)),w=step*.68
  const peak=Math.max(...values)
  const merge=kind==='merge'
  // Pause at both ends, then restore the initial order before repeating.
  const scene=values.map((value,id)=>{
    const h=78*value/peak
    const fill=(merge?id<split:id%2===0)?'#82b7e5':'#73c6af'
    const at=([x,y])=>[240+x*step,108+y*134]
    const first=at(frames[0][id])
    const keys=[first,first]
    let prev=first
    for(const frame of frames.slice(1)){
      const next=at(frame[id])
      const lift=merge?0:Math.sign(next[0]-prev[0])*85
      keys.push([prev[0],prev[1]-lift],[next[0],next[1]-lift],next,next)
      prev=next
    }
    keys.push(prev,prev,prev,prev,first,first)
    const points=keys.map(p=>p.join(' ')).join(';')
    return '<rect data-index="'+id+'" x="'+(-w/2)+'" y="'+(-h)+'" width="'+w+'" height="'+h+'" rx="2" fill="'+fill+'" transform="translate('+first.join(' ')+')">'+
      '<animateTransform attributeName="transform" type="translate" dur="'+(keys.length-1)*.19+'s" values="'+points+'" repeatCount="indefinite"/></rect>'
  }).join('')
  const rails=(merge?[109,243]:[176]).map(y=>'<path d="M22 '+y+'h436" stroke="#859098" stroke-width="1"/>').join('')
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 280" aria-label="'+kind+'">'+rails+scene+'</svg>'
}

module.exports=[
 ['Stable merge','merge',[1,3,5,7,2,3,4,6],4,0],
 ['Fisher–Yates shuffle','shuffle',[1,2,3,4,5,6,7,8],0,1234]
].map(([title,...args])=>({title,source:'const args='+JSON.stringify(args)+';\n'+trace+'\n'+render+'\nprocess.stdout.write(render(...args));',svg:render(...args)}))
module.exports.trace=trace
