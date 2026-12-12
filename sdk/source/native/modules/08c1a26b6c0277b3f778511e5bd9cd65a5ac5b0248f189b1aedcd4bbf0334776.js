function(require,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const studies_mjs_1 = require("../components/studies.mjs");
const registered_options_mjs_1 = require("./registered-options.mjs");
exports.default = { ...{ "id": "vector-projection-study", "title": "Projection onto a line", "description": "Orthogonal vector decomposition using the exact dot product.", "dimension": 2, "props": { "angle": { "label": "Line angle", "type": "number", "default": 0.32, "minimum": -1.5, "maximum": 1.5, "step": 0.02 }, "vectorX": { "label": "Vector x", "type": "number", "default": 2.5, "minimum": -3, "maximum": 3, "step": 0.1 }, "vectorY": { "label": "Vector y", "type": "number", "default": 2, "minimum": -2.5, "maximum": 2.5, "step": 0.1 } }, "labelMode": "discrete", "labelParameters": [], "labelSamples": [{ "vectorX": 0, "vectorY": 0 }, { "angle": 0, "vectorX": 2, "vectorY": 0 }, { "angle": 0, "vectorX": 0, "vectorY": 2 }] }, build: (p, { preview }) => (0, studies_mjs_1.VectorProjectionStudy)({ ...p, ...(0, registered_options_mjs_1.projectionOptions)(preview) }) };

}
