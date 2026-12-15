// Wrap only finished SMIL exports. A nested SVG image isolates the poster's
// IDs, styles and selectors from the moving artwork and from adjacent figures.
module.exports=function motionPreference(svg,poster){
 const header=svg.match(/^<svg\b[^>]*>(?:<title>[^<]*<\/title>)?/)
 if(!header||!svg.endsWith('</svg>'))throw Error('Missing animated SVG root')
 const media='<style>@media(prefers-reduced-motion:reduce){[data-dd-motion]{display:none}[data-dd-still]{display:inline}}</style>'
 const still='<image data-dd-still="" display="none" width="100%" height="100%" href="data:image/svg+xml,'+encodeURIComponent(poster)+'"/>'
 return header[0]+media+'<g data-dd-motion="">'+svg.slice(header[0].length,-6)+'</g>'+still+'</svg>'
}
