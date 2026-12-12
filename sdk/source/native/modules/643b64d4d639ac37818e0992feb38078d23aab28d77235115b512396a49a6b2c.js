function(require,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const spatial_mjs_1 = require("../components/spatial.mjs");
const registered_options_mjs_1 = require("./registered-options.mjs");
exports.default = { ...{ "id": "sphere-section", "title": "Plane section of a sphere", "description": "The intersection with z = h is a circle of radius √(1 − h²).", "dimension": 3, "props": { "height": { "label": "Plane height", "type": "number", "default": 0.38, "minimum": -0.95, "maximum": 0.95, "step": 0.01 }, "azimuth": { "label": "Azimuth", "type": "number", "default": -0.8, "minimum": -3.14, "maximum": 3.14, "step": 0.01 }, "elevation": { "label": "Elevation", "type": "number", "default": 0.35, "minimum": -1.55, "maximum": 1.55, "step": 0.01 }, "material": { "label": "Material", "type": "string", "default": "translucent", "enum": ["shaded", "translucent", "wireframe", "legacy"] } }, "adaptivePreview": true, "labelMode": "numeric", "numericLabels": [{ "parts": ["x^2+y^2=1-h^2,\\quad z=h=", ""], "formats": [{ "integerDigits": 1, "decimals": [0, 1, 2, 3, 4, 5], "signed": true }] }] }, build: (p, { preview }) => (0, spatial_mjs_1.SphereSection)({ ...p, ...(0, registered_options_mjs_1.sectionOptions)(preview) }) };

}
