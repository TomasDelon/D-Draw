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
