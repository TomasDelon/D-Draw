// Fixed instruction set shared by sampling, playback and standalone SVGs.
// Registers hold literals or earlier results. No authored code runs in JS.
module.exports=function evaluate(op,a){
 const [x,y,z]=a
 const unit=v=>Math.min(1,Math.max(0,v))
 const mix=(l,r,f)=>l+(r-l)*unit(f)
 switch(op){
  case '+':return x+y
  case '-':return x-y
  case '*':return x*y
  case '/':return x/y
  case '^':return x**y
  case '%':return x-y*Math.floor(x/y)
  case 'hypot':return Math.hypot(x,y)
  case 'loopSin':{
   // Cross-fade to the preceding period at the seam.
   const u=unit((y-z)/Math.min(.18,z/3)+1)
   return +mix(Math.sin(x*y),Math.sin(x*(y-z)),u*u*(3-2*u)).toFixed(12)
  }
  case 'step':return Number(y>=x)
  case 'atan2':return +Math.atan2(x,y).toFixed(12)
  case 'sin':case 'cos':return +Math[op](x).toFixed(12)
  case 'abs':case 'floor':case 'sqrt':return Math[op](x)
  case 'min':case 'max':return Math[op](...a)
  case 'ease':{const k=unit((z-x)/(y-x));return k*k*(3-2*k)}
  case 'mix':return mix(x,y,z)
  case 'tint':
   if(!/^#[a-fA-F0-9]{6}$/.test(x)||!/^#[a-fA-F0-9]{6}$/.test(y))throw TypeError('Expected two RGB colors')
   return '#'+[1,3,5].map(i=>Math.round(mix(parseInt(x.slice(i,i+2),16),parseInt(y.slice(i,i+2),16),z)).toString(16).padStart(2,'0')).join('')
  case 'pick':return a[1+((Math.floor(x)%(a.length-1))+(a.length-1))%(a.length-1)]
  case 'sum':return a.reduce((s,n)=>s+n,0)
  case 'join':return a.join(' ')
  case 'pose':return 'translate('+x+' '+y+') rotate('+z+') scale('+a[3]+')'
 }
 throw TypeError('Unknown scene instruction '+op)
}
