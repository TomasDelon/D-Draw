// SVG animation is confined to the section compiler.
const extensions=Object.freeze({
 'static-svg':'.svg','interactive-svg':'.svg','animated-svg':'.svg',
 'inline-svg':'.mjs',html:'.html'
});
const sectionFormats=Object.freeze(Object.keys(extensions).filter(key=>extensions[key]==='.svg'));
module.exports={extensions,sectionFormats};
