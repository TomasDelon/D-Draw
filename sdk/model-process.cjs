const {expr}=require('./lab-api.cjs')('light')
module.exports=function processModel(op,a,{number}){
 const count=n=>{if(a.length!==n)throw TypeError(op+' expects '+n+' arguments')}
 const steps=(s,max=4096)=>{const n=number(s);if(!Number.isInteger(n)||n<1||n>max)throw RangeError('Expected step count from 1 to '+max);return n}
 const finite=x=>{if(!Number.isFinite(x)||Math.abs(x)>1e100)throw RangeError('Non-finite or divergent process');return x}
 if(op==='iterate'){
  count(3);const f=expr(a[0],['x']),n=steps(a[2]);let x=finite(number(a[1]));const p=[[0,x,0]]
  for(let i=1;i<=n;i++){x=finite(f(x));p.push([i,x,0])}return {lines:[p],flat:true}
 }
 if(op==='descent'){
  count(5);const f=expr(a[0],['x','y']),rate=number(a[3]),n=steps(a[4]);let x=finite(number(a[1])),y=finite(number(a[2]));if(!(rate>0))throw RangeError('Expected positive learning rate')
  const p=[[x,y,0]]
  for(let i=0;i<n;i++){const h=1e-5*Math.max(1,Math.abs(x),Math.abs(y)),dx=(f(x+h,y)-f(x-h,y))/(2*h),dy=(f(x,y+h)-f(x,y-h))/(2*h);x=finite(x-rate*dx);y=finite(y-rate*dy);p.push([x,y,0])}
  return {lines:[p],flat:true}
 }
 if(op==='euler'){
  count(5);const f=expr(a[0],['x','y']),start=number(a[1]),end=number(a[3]),n=steps(a[4]);let y=finite(number(a[2]));if(!(end>start))throw RangeError('Expected increasing interval')
  const h=(end-start)/n,p=[[start,y,0]]
  for(let i=0;i<n;i++){y=finite(y+h*f(start+i*h,y));p.push([start+(i+1)*h,y,0])}return {lines:[p],flat:true}
 }
 if(op==='walk'){
  count(2);let state=number(a[0]);if(!Number.isInteger(state)||state<0||state>0xffffffff)throw RangeError('Expected unsigned 32-bit seed');const n=steps(a[1]);let y=0;const p=[[0,0,0]]
  for(let i=1;i<=n;i++){state=(Math.imul(state,1664525)+1013904223)>>>0;y+=state<0x80000000?-1:1;p.push([i,y,0])}return {lines:[p],flat:true}
 }
 if(op==='fourier'){
  count(3);const f=expr(a[0],['x']),terms=steps(a[1],64),n=steps(a[2],512),samples=512,coeff=[]
  for(let k=0;k<=terms;k++){let c=0,s=0;for(let j=0;j<samples;j++){const x=-Math.PI+2*Math.PI*j/samples,v=finite(f(x));c+=v*Math.cos(k*x);s+=v*Math.sin(k*x)}coeff.push([2*c/samples,2*s/samples])}
  const p=Array.from({length:n+1},(_,i)=>{const x=-Math.PI+2*Math.PI*i/n;let y=coeff[0][0]/2;for(let k=1;k<=terms;k++)y+=coeff[k][0]*Math.cos(k*x)+coeff[k][1]*Math.sin(k*x);return [x,finite(y),0]});return {lines:[p],flat:true}
 }
 if(op==='mandelbrot'){
  count(2);const n=steps(a[0],128),iterations=steps(a[1],256),lines=[]
  for(let j=0;j<n;j++){let run=-1;for(let i=0;i<=n;i++){let inside=false;if(i<n){const cr=-2+3*(i+.5)/n,ci=-1.5+3*(j+.5)/n;let x=0,y=0,k=0;while(k<iterations&&x*x+y*y<=4){const t=x*x-y*y+cr;y=2*x*y+ci;x=t;k++}inside=k===iterations}if(inside&&run<0)run=i;if(!inside&&run>=0){const y=-1.5+3*(j+.5)/n;lines.push([[-2+3*run/n,y,0],[-2+3*i/n,y,0]]);run=-1}}}return {lines,flat:true}
 }

}
