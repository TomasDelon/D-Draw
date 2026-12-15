module.exports=function gaussian(source,api){
 const {expr,args,path,line,arrow,label,dot,blue,gold,teal,muted}=api;
 // BEGIN ticks
 const ticks=source.endsWith('.ticks()');
 if(ticks){source=source.slice(0,-8);if(api.annotations!=='details')throw TypeError('Use .ticks().details() for numbered ticks')}
 // END ticks
 const fields=args(source.slice(9,-1));
 if(!source.endsWith(')')||![2,3].includes(fields.length))throw TypeError('Expected gaussian(mean,deviation[,halfWidthInDeviations])');
 const [mean,sigma,k]=fields.map(s=>expr(s,[])());
 if(!(sigma>=1e-6&&sigma<=1e6&&Math.abs(mean)<=1e6))throw RangeError('Use a finite mean and positive standard deviation in [0.000001,1000000]');
 const area=k!==undefined;
 if(area&&!(k>=.01&&k<=4))throw RangeError('Choose a central half width of 0.01 to 4 deviations');
 const peak=1/(sigma*Math.sqrt(2*Math.PI)),density=z=>Math.exp(-z*z/2);
 const X=z=>360+79*z,Y=z=>289-224*density(z);
 const curve=(a,b,n)=>Array.from({length:n+1},(_,i)=>{
  const z=a+(b-a)*i/n;
  return [X(z),Y(z)];
 });
 const fixed=arrow(25,289,698,289,muted,1)+line(360,289,360,65,muted,1,'4 4')
  +path(curve(-4,4,200),blue,2)+label(360,42,'μ')+label(693,309,'x');
 // Integrate in standardized coordinates so scale and translation do not
 // affect the measured mass. Simpson panels cover only the bounded interval.
 function mass(z){
  const n=512,h=z/n;
  let sum=1+density(z);
  for(let i=1;i<n;i++)sum+=(i%2?4:2)*density(i*h);
  return 2*h*sum/(3*Math.sqrt(2*Math.PI));
 }
 const fmt=x=>String(+x.toPrecision(5)).replace('-','−');
 function frame(q){
  const z=area?k*q:8*q-4;
  const observations={mean,sigma,peak,x:mean+sigma*z,density:peak*density(z),loopCloses:false};
  const handles=[];
  let svg=fixed;
  // BEGIN ticks
  if(ticks){
   for(let j=-3;j<=3;j++)svg+=line(X(j),285,X(j),293,muted,1)+label(X(j),318,fmt(mean+sigma*j));
   svg+=line(52,65,360,65,muted,1,'4 4');
  }
  // END ticks
  if(area){
   observations.interval=[mean-sigma*z,mean+sigma*z];
   observations.probability=mass(z);
   if(z)svg+='<g opacity=".23">'+path([[X(-z),289],...curve(-z,z,100),[X(z),289]],'none',0,blue)+'</g>';
   if(api.annotations==='details')svg+=label(360,337,'P ≈ '+fmt(observations.probability),teal);
  }
  for(const a of area&&z?[-z,z]:[z]){
   const at=[X(a),Y(a)];
   handles.push({at,hit:20,action:'edit',domain:area?[0,k]:[-4,4]});
   svg+=line(X(a),289,...at,gold,1.3,'4 3')+dot(...at,teal,4);
   // BEGIN ticks
   if(ticks)continue;
   // END ticks
   if(api.annotations==='details'&&(!area||z>.42))svg+=label(X(a),308,fmt(mean+sigma*a),gold);
  }
  return {svg,observations,handles};
 }
 return {frame,poster:area?1:.625,initial:area?1:.625,
  seek:(x,y,t,start)=>area?(start.x<360?-1:1)*(x-360)/(79*k):(x-44)/632,
  describe:o=>area?'Central probability '+o.probability.toFixed(5):'Density '+fmt(o.density)+' at '+fmt(o.x)};
};
