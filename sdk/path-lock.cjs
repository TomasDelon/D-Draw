// Reuse the animation equations for pointer, touch, keyboard and host edits.
// Every control follows the same phase. Points without a track stay fixed.
function installLock(demo,kind,tracks,parameters){
 const {spec,initial}=demo;
 const drawing={tracks,spec:{kind,points:spec.points}};
 const curve=kind==='curve';
 const ids=new Set(tracks.map(t=>t.id));
 const keys=Object.keys(initial);
 const state=t=>parameters(drawing,initial,t);
 const steps=192;
 const grid=Array.from({length:steps+1},(_,i)=>state(i/steps));
 // Locate the nearest branch, then refine on the analytic curve. Retain
 // endpoints and exact grid hits, including cusps and self-intersections.
 function nearest(error){
  let best=Infinity,chosen;
  function cost(p){
   const value=error(p);
   if(value<best){best=value;chosen=p}
   return value;
  }
  const scores=grid.map(cost);
  if(best>0)for(let i=0;i<=steps;i++){
   const prev=scores[i-1]??Infinity,next=scores[i+1]??Infinity;
   if(scores[i]>prev||scores[i]>next||scores[i]===prev&&scores[i]===next)continue;
   let a=Math.max(0,i-1)/steps,b=Math.min(steps,i+1)/steps;
   for(let j=0;j<52;j++){
    const third=(b-a)/3;
    if(cost(state(a+third))<cost(state(b-third)))b-=third;
    else a+=third;
   }
  }
  return chosen;
 }
 const draw=demo.draw,validate=demo.validate;
 const inverse=curve?null:coordinateFrame(spec.viewport).inverse;
 demo.draw=(params,g)=>draw(params,{...g,handle(id,point,title,move,options){
  const n=spec.points.find(p=>p.id===id);
  const target=n?.type==='inversion'?n.point:id;
  if(!ids.has(target))return;
  g.handle(id,point,title,q=>{
   let cost;
   if(curve){
    const value=move(q)[id];
    cost=p=>(p[id]-value)**2;
   }else if(n.type==='slider'){
    const [x,y]=inverse(q);
    cost=p=>{
     const [a,b]=constructionMath.evaluate(spec,p)[id];
     return (x-a)**2+(y-b)**2;
    };
   }else{
    const [x,y]=inverse(q);
    const center=n.type==='inversion'?spec.points.find(p=>p.id===n.center).at:null;
    cost=p=>{
     let a=p[target+'X'],b=p[target+'Y'];
     if(center){
      const u=a-center[0],v=b-center[1],k=n.radius**2/(u*u+v*v);
      a=center[0]+u*k;b=center[1]+v*k;
     }
     return (x-a)**2+(y-b)**2;
    };
   }
   const result=nearest(cost);
   return Object.fromEntries(keys.map(k=>[k,result[k]]));
  },options);
 }});
 demo.validate=p=>{
  validate(p);
  const error=q=>keys.reduce((sum,k)=>sum+(p[k]-q[k])**2,0);
  if(error(nearest(error))>1e-14)throw RangeError('Point outside locked trajectory');
 };
}
function lockProgram(kind,tracks){
 const {json}=require('./svg-markup.cjs');
 const {parameters}=require('./trajectory.cjs');
 // The original single-turn program is embedded verbatim in RC2 revisions.
 if(!String(parameters).includes('t*(a??1)'))throw Error('Check legacy trajectory serialization');
 let solver=tracks.some(t=>t.op==='spin'&&t.values.length)?parameters:String(parameters).replace('t*(a??1)','t');
 let install=String(installLock);
 if(!tracks.some(t=>t.op==='fraction')){
  solver=String(solver).replace(/^   case 'fraction':.*\n/m,'');
  install=install.replace(/^   }else if\(n.type==='slider'\)\{[\s\S]*?(?=^   }else\{)/m,'');
 }
 return '('+install+')(cases.at(-1),'+json(kind)+','+json(tracks)+','+solver+');';
}
module.exports={lockProgram};
