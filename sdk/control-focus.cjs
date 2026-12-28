'use strict'
// The pointer target may include a body, a vector and a label. Highlight
// the painted pixels for keyboard navigation, never the enclosing rectangle.
const css='[data-control]:focus,[data-span]:focus,[data-handle]:focus,[role="slider"]:focus{outline:none!important}'+
 '[data-control]:focus-visible,[data-span]:focus-visible,[data-handle]:focus-visible,[role="slider"]:focus-visible{filter:drop-shadow(0 0 3px #79c7f5)}'+
 'svg:hover circle[data-handle][fill-opacity="0"],svg:hover circle[data-point][fill="transparent"]{fill-opacity:0!important}'
const style='<style id="dd-control-focus">'+css+'</style>'
module.exports={css,style}
