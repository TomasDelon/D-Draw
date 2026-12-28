'use strict'
// Node identity is the input index. Keep it through rotations and record
// every prefix in row-major order so a program can seek without replay.
module.exports=function searchTree(keys,balanced){
 const n=keys.length,root=[],height=[],rotations=[],depth=[],parent=[]
 const rank=keys.map(x=>keys.filter(v=>v<x).length)
 let tree,changes
 const h=node=>node?.height??0
 function update(node){
  node.height=1+Math.max(h(node.left),h(node.right))
  return node
 }
 function rotate(node,side,other){
  changes++
  const top=node[side]
  node[side]=top[other]
  top[other]=update(node)
  return update(top)
 }
 function add(node,i){
  if(!node)return {i,height:1}
  const side=keys[i]<keys[node.i]?'left':'right',other=side==='left'?'right':'left'
  node[side]=add(node[side],i)
  if(!balanced||h(node[side])-h(node[other])<=1)return update(node)
  const child=node[side]
  if(h(child[other])>h(child[side]))node[side]=rotate(child,other,side)
  return rotate(node,side,other)
 }
 for(let i=0;i<n;i++){
  changes=0
  tree=add(tree,i)
  root.push(tree.i);height.push(tree.height);rotations.push(changes)
  const d=Array(n).fill(-1),p=Array(n).fill(-2)
  function visit(node,level,from){
   if(!node)return
   d[node.i]=level;p[node.i]=from
   visit(node.left,level+1,node.i);visit(node.right,level+1,node.i)
  }
  visit(tree,0,-1)
  depth.push(...d);parent.push(...p)
 }
 return new Map(Object.entries({root,height,rotations,depth,parent,rank}))
}
