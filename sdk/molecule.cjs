// Molecular annotations are explicit; diagnostics do not infer missing hydrogens.
const elements=new Set('H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(' '))
module.exports=function molecule({sites,commands,pair,number,get,views}){
 const generic=new Set(),charges=new Map(),bonds=[],seen=new Set(),hydrogens=new Map()
 for(const [op,...a] of commands){
  if(op==='isotope'){
   const site=get(a[0]),mass=number(a[1])
   if(a.length!==2||site.massNumber||!Number.isInteger(mass)||mass<1||mass>350)throw RangeError('Declare one integer mass number from 1 to 350')
   site.massNumber=mass;continue
  }
  if(op==='hydrogens'){
   if(a.length!==2||hydrogens.has(a[0]))throw SyntaxError('Use hydrogens(site,count) once per atom')
   get(a[0]);const n=number(a[1]);if(!Number.isInteger(n)||n<0||n>4)throw RangeError('Hydrogen count must be an integer from 0 to 4')
   hydrogens.set(a[0],n);continue
  }
  if(op==='generic'){
   if(a.length!==1||generic.has(a[0]))throw SyntaxError('Use generic(site) once per placeholder')
   get(a[0]);generic.add(a[0]);continue
  }
  if(op==='charge'){
   if(a.length!==2||charges.has(a[0]))throw SyntaxError('Use charge(site,integer) once per atom')
   get(a[0]);const n=number(a[1]);if(!Number.isInteger(n)||Math.abs(n)>8)throw RangeError('Use an integer formal charge between -8 and 8')
   charges.set(a[0],n);continue
  }
  if(op!=='bond'||a.length<2||a.length>3)throw SyntaxError('Use bond(A,B[,order])')
  const [u,v,n='1']=a;pair(u,v);const key=[u,v].sort().join(':')
  if(seen.has(key))throw TypeError('Duplicate bond');seen.add(key)
  const order=number(n);if(![1,2,3].includes(order))throw RangeError('Use bond order 1, 2 or 3')
  bonds.push({a:u,b:v,order,id:[u,v].sort().join(':')})
 }
 for(const site of sites){
  const match=/^([A-Z][a-z]?)\d*$/.exec(site.id)
  if(!match)throw TypeError('Use an element symbol with an optional index')
  site.symbol=match[1];site.placeholder=generic.has(site.id);site.charge=charges.get(site.id)||0
  if(views&&!hydrogens.has(site.id)&&site.symbol!=='H')throw TypeError('Declare hydrogens('+site.id+',count) for every non-hydrogen atom in views()')
  site.hydrogens=hydrogens.get(site.id)||0
  if(site.placeholder&&site.massNumber)throw TypeError("An isotope needs an element")
  if(!site.placeholder&&!elements.has(site.symbol))throw TypeError('Unknown element '+site.symbol+'; declare generic('+site.id+') for a placeholder')
 }
 const diagnostics=[]
 const limits={H:1,B:3,C:4,N:3,O:2,F:1,Cl:1,Br:1,I:1}
 for(const site of sites){
  const valence=site.hydrogens+bonds.reduce((sum,b)=>sum+(b.a===site.id||b.b===site.id?b.order:0),0)
  const limit=limits[site.symbol]
  if(site.placeholder)continue
  if(site.charge || limit===undefined)diagnostics.push({site:site.id,message:'Valence rules for this element or charge are not checked'})
  else if(valence<limit)diagnostics.push({site:site.id,message:"Incomplete common valence. No hydrogen atoms were inferred."})
  else if(valence>limit)diagnostics.push({site:site.id,message:'Bond valence '+valence+' exceeds common valence '+limit})
 }
 return {parts:bonds,bonds,diagnostics,totalCharge:sites.reduce((sum,s)=>sum+s.charge,0)}
}
