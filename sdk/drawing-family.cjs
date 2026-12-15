// The original horizontal cut grammar retains its own byte-compatible output.
const named=/^[A-Za-z]\w*\s*=/;
function section(s){
 return /^cut\(/.test(s)?/\b(?:torus|helicoid|plane)\(|\.(?:linked|inverse|range|view|detail|measure|orbit|sweep|hold|loop)\b/.test(s):
  named.test(s)&&/[;\n]\s*cut\(/.test(s);
}
function equation(s){
 return /^(?:surface|sphere|torus|curve3|repeat)\(/.test(s)||
  named.test(s)&&(/\b(?:surface|sphere|torus|curve3|repeat|chord)\s*\(/.test(s)||
   /\bpoint\s*\([^()]*,[^()]*,[^()]*\)/.test(s)&&/;\s*show\s*\(/.test(s));
}
function compactCut(s){return typeof s==='string'&&s.startsWith('cut(')&&!section(s)}
module.exports={section,equation,compactCut};

// Resolve the surrounding language before shorthand expands embedded expressions.
// A plot alone must never reassign an existing construction to another parser.
function modelSelection(source,rows,legacy){
 const explicit=rows.indexOf('model()')
 const styled=rows.some(row=>/^show\(.*\)\.\w+/.test(row)||/^show\(.*\b[A-Z]\w*\.\w+/.test(row))
 const concise=rows.some(row=>/^(?:labels|sequence|paintOrder|swatch)\(|^[a-z]\w*\s*=\s*animate\(/.test(row))||
  (source.includes('sphere(')&&source.includes('tangentPlane(')&&source.includes('dot('))||
  rows.some(row=>/^(?:[A-Z]\w*\s*=\s*(?:on|plane|cylinder|line|reflect|project)\(|[a-z]\w*\s*=\s*drag\()/.test(row))
 if(explicit>=0)return {lower:styled||concise,explicit}
 const native=rows.some(row=>/^[A-Z]\w*\s*=\s*(?:line|graph|patch|solid|fieldArrows|sheets|frame|sectionMesh|torusKnot|sweep)\(/.test(row))
 const plot=rows.some(row=>/^[A-Z]\w*\s*=\s*plot\(/.test(row))
 if(!legacy&&plot&&!native&&!styled&&!concise&&rows.some(row=>/^[A-Z]\w*\s*=\s*(?:sphere|torus|surface|point|curve3|drag|repeat|chord)\s*\(/.test(row))){
  const error=new TypeError('An assigned plot would change the drawing family. Start with model() for shared objects or use panels() for separate drawings.')
  error.code='DD_FAMILY_CONFLICT'
  throw error
 }
 return {lower:styled||concise||native||plot,explicit}
}
module.exports.modelSelection=modelSelection
