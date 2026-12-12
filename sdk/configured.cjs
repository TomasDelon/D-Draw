// Explicit migration alternatives. These reproduce the mathematical topics,
// not the pixel-identical historical MathJax posters. The originals stay intact.
const variants=Object.freeze({triangle:'construction-altitudes',vector:'projection-configured',secant:'secant-configured',sphere:'sphere-section'});
function configuredSpec(id){if(!Object.hasOwn(variants,id))throw RangeError('No configured alternative for '+id);return structuredClone(require('./examples/'+variants[id]+'.json'))}
function configuredAlternatives(){return Object.keys(variants).map(id=>({id,specId:configuredSpec(id).id,kind:configuredSpec(id).kind,visualCompatibility:'new configurable composition; original renderer available'}))}
module.exports={configuredSpec,configuredAlternatives};
