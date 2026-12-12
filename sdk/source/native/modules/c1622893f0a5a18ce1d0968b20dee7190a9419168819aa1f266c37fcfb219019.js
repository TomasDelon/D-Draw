function(require,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.inline = inline;
exports.svg = svg;
const core_js_1 = require("./engine/src/core.js");
const mathjax_js_1 = require("./engine/src/mathjax.js");
function inline(markup, prefix) {
if (typeof prefix !== "string" || !/^[a-zA-Z_][A-Za-z0-9_-]*$/.test(prefix))
throw new Error('Invalid SVG prefix');
return markup.replace(/\sid="([^"]+)"/g, (_, id) => ' id="' + prefix + '-' + id + '"')
.replace(/url\(#([^)]+)\)/g, (_, id) => 'url(#' + prefix + '-' + id + ')')
.replace(/\b(href|xlink:href)="#([^"]+)"/g, (_, key, id) => key + '="#' + prefix + '-' + id + '"')
.replace(/(aria-labelledby|aria-describedby)="([^"]+)"/g, (_, key, ids) => key + '="' + ids.split(/\s+/).map(id => prefix + '-' + id).join(' ') + '"');
}
function svg(scene, { theme = 'inherit', prefix, background = true } = {}) {
if (!['light', 'dark', 'inherit'].includes(theme))
throw new Error('Expected light, dark or inherit');
let xml = typeof scene === 'string' ? scene : (0, core_js_1.renderDiagram)(scene, mathjax_js_1.renderMath, { labelPlacementPrecision: 3 });
if (theme !== 'inherit') {
const dark = theme === 'dark', ink = dark ? '#ededed' : '#202020', muted = dark ? '#a0a0a0' : '#737373', paper = dark ? '#101010' : '#fcfcfc';
xml = xml.replaceAll(/var\(--(ink|muted|figure-bg),[^)]+\)/g, (_, k) => k === 'ink' ? ink : k === 'muted' ? muted : paper)
.replace(/^<svg /, '<svg color="' + ink + '" ');
if (background) {
const box = xml.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
xml = xml.replace(/^<svg [^>]+>/, s => s + '<rect x="' + box[0] + '" y="' + box[1] + '" width="' + box[2] + '" height="' + box[3] + '" fill="' + paper + '" stroke="none"/>');
}
}
return prefix ? inline(xml, prefix) : xml;
}

}
