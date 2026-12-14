// The original horizontal cut grammar retains its own byte-compatible output.
const named=/^[A-Za-z]\w*\s*=/;
function section(s){
 return /^cut\(/.test(s)?/\b(?:torus|helicoid|plane)\(|\.(?:linked|inverse|range|view)\b/.test(s):
  named.test(s)&&/[;\n]\s*cut\(/.test(s);
}
function equation(s){
 return /^(?:surface|sphere|torus|curve3|repeat)\(/.test(s)||
  named.test(s)&&/\b(?:surface|sphere|torus|curve3|repeat|point)\s*\(/.test(s);
}
function compactCut(s){return typeof s==='string'&&s.startsWith('cut(')&&!section(s)}
module.exports={section,equation,compactCut};
