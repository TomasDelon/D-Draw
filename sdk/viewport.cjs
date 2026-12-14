// Serialized into standalone SVGs. Pointer capture can retarget a click to
// the root. Hit-test again at the actual location before fitting the view.
function background(root,e){
 const surface=root.getRootNode();
 const node=surface.elementFromPoint?.(e.clientX,e.clientY)||e.target;
 if(!root.contains(node)||node.closest('[data-handle],[data-control],[role="button"],[data-md-object],[data-detail]'))return false;
 if(node===root||node.id==='canvas'||node.id==='md-viewport')return true;
 if(node.localName!=='rect')return false;
 const view=node.ownerSVGElement.viewBox.baseVal;
 return node.getAttribute('fill')==='transparent'||
  (node.x.baseVal.value===0&&node.y.baseVal.value===0&&
   (node.width.baseVal.value>=view.width&&node.height.baseVal.value>=view.height||
    node===root.querySelector(':scope > rect')||node.parentNode.id==='canvas'));
}
function controls(program,native,priorCues=false){
 // Adapt only compiler-owned code. The old runtime stays available for
 // signed revisions and for hosts that embed historical scenes.
 const handler="listen(root,'dblclick',e=>{e.stopImmediatePropagation();if(e.button===0&&("+background+")(root,e)){e.preventDefault();api.fit()}},{capture:true});";
 program=program.replace(" listen(root,'keydown',",()=>handler+"\n listen(root,'keydown',");
 if(native)return program
  .replace('(preview || liveSphere) && supportsPreview(config.id)','liveSphere && supportsPreview(config.id)')
  .replaceAll('zoom * factor, 1, 6','zoom * factor, .5, 4')
  .replace('saved.zoom < 1 || saved.zoom > 6','saved.zoom < .5 || saved.zoom > 4')
  .replace("1.6:1/1.6),1,6)","1.6:1/1.6),.5,4)");
 if(!priorCues){
  // Keep the proximity response, with a quiet floor for distant movable points.
  // Stop the opacity transition during capture so adjacent points clear at once.
  const cue="n.style.setProperty('--cue',";
  program=program.replace(cue,`if(t?.handle&&t.move){
    if(dragging)n.style.setProperty('transition','none','important');else n.style.removeProperty('transition');
    const available=hovered&&!reading?Math.max(.22,near):0;
    n.style.setProperty('--cue',dragging?(active.t&&t===activeTarget ? .92 : 0):
     t===activeTarget||lit&&focused ? .92 : available);
   }else `+cue);
 }
 return program.replace("listen(svg,'wheel',","listen(svg.ownerSVGElement||svg,'wheel',")
  .replace('clamp(v.z,1,4);','clamp(v.z,.5,4);if(z<=1)return {...v,z,x:320,y:180};')
  .replace('clamp(z,1,4)','clamp(z,.5,4)')
  .replace('-.5,.5)),1,4)','-.5,.5)),.5,4)');
}
module.exports={controls,background};
