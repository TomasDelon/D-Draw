function(require,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.boot = boot;
const player_mjs_1 = require("./player.mjs");
function boot(provider) {
const root = document.documentElement;
try {
const config = JSON.parse(root.querySelector('#md-config').textContent);
(0, player_mjs_1.mountSvg)(root, config, provider);
}
catch (error) {
root.setAttribute('data-md-error', String(error.message || error));
console.error('Math Diagrams interactive SVG:', error);
}
}

}
