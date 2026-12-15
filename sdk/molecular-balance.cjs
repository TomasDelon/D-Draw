// Named sites provide the mapping. Grouped hydrogens stay on their parent.
function compareMolecules(before,after,mode='reaction'){
 if(!['reaction','resonance'].includes(mode))throw TypeError('Expected reaction or resonance')
 function graph(source){
  if(!/^\s*molecule\(\)\s*(?:;|\n)/.test(source))throw TypeError('Use molecule() sources')
  const {spec}=require('./schematic.cjs').parse(source)
  if(spec.sites.some(p=>p.placeholder))throw TypeError('Cannot balance generic atoms')
  return spec
 }
 const a=graph(before),b=graph(after)
 if(a.sites.length!==b.sites.length)throw TypeError('Atom count changed')
 if(a.totalCharge!==b.totalCharge)throw TypeError('Total formal charge changed')
 const mapping=a.sites.map(p=>{
  const q=b.sites.find(q=>q.id===p.id)
  if(!q||q.massNumber!==p.massNumber||p.hydrogens!==q.hydrogens)throw TypeError('Atom identity or grouped hydrogen count changed at '+p.id)
  return {id:p.id,charge:[p.charge,q.charge],pairs:[p.pairs,q.pairs]}
 })
 const orders=g=>new Map(g.bonds.map(b=>[b.id,b.order]))
 const u=orders(a),v=orders(b)
 const changes=[]
 for(const id of new Set([...u.keys(),...v.keys()])){
  const from=u.get(id)||0,to=v.get(id)||0
  if(mode==='resonance'&&(!from||!to))throw TypeError('Resonance requires unchanged connectivity at '+id)
  if(from!==to)changes.push({id,from,to})
 }
 const report={mode,mapping,totalCharge:a.totalCharge,changes}
 if(mode==='resonance'){
  const valence={H:1,B:3,C:4,N:5,O:6,F:7,Cl:7,Br:7,I:7}
  function electrons(g){
   let total=0
   for(const p of g.sites){
    const paired=p.pairs??0
    const order=g.bonds.reduce((n,b)=>n+(b.a===p.id||b.b===p.id?b.order:0),p.hydrogens)
    if(valence[p.symbol]===undefined||valence[p.symbol]-order-2*paired!==p.charge)
     throw TypeError('Unsupported or inconsistent electron count at '+p.id)
    total+=2*paired+order+p.hydrogens
   }
   return total
  }
  report.electrons=electrons(a)
  if(report.electrons!==electrons(b))throw TypeError('Valence electron count changed')
 }
 return report
}
module.exports={compareMolecules}
