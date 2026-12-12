function(require,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sectionOptions = exports.projectionOptions = void 0;
const projectionOptions = () => ({ interactive: true });
exports.projectionOptions = projectionOptions;
const sectionOptions = preview => ({ stable: true, fixedFrame: true, preview, interactive: true });
exports.sectionOptions = sectionOptions;

}
