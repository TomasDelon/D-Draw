import {Figure2D, MathLabel, Vector, palette2D as ink} from '../components/planar.mjs';
import {line, rect} from '../engine/src/core.js';
import {numberTemplate, parameter} from '../interactive/definition.mjs';

const glassIndex = 1.5;
const airIndex = 1;
const criticalDegrees = Math.asin(airIndex / glassIndex) * 180 / Math.PI;
const radians = degrees => degrees * Math.PI / 180;

export function solveRefraction(angle) {
  const offset = angle - criticalDegrees;
  const critical = Math.abs(offset) <= 2 * Number.EPSILON * criticalDegrees;
  const totalInternalReflection = offset > 0 && !critical;
  const sine = glassIndex / airIndex * Math.sin(radians(angle));
  const transmittedDegrees = totalInternalReflection ? null
    : critical ? 90 : Math.asin(Math.min(1, sine)) * 180 / Math.PI;
  return {incidentDegrees: angle, transmittedDegrees, totalInternalReflection};
}

const angleSlots = [{integerDigits: 2, decimals: 1}];
const incidentLabel = numberTemplate(['\\theta_i=', '^\\circ'], angleSlots);
const transmittedLabel = numberTemplate(['\\theta_t=', '^\\circ'], angleSlots);
const id = 'benchmark-snell';
const title = 'Refraction from glass into air';

export default {
  id, title,
  labelMode: 'numeric',
  numericLabels: [incidentLabel.spec, transmittedLabel.spec],
  props: {angle: parameter('Incident angle (degrees)', 25, 0, 65, .5)},
  build({angle}) {
    const {incidentDegrees, transmittedDegrees, totalInternalReflection} = solveRefraction(angle);
    const pivot = [174, 159];
    const endpoint = (degrees, length, sideX, sideY) => [
      pivot[0] + sideX * length * Math.sin(radians(degrees)),
      pivot[1] + sideY * length * (degrees === 90 ? 0 : Math.cos(radians(degrees)))
    ];
    const incident = endpoint(incidentDegrees, 98, -1, 1);
    const reflected = endpoint(incidentDegrees, 74, 1, 1);
    const scene = Figure2D({
      id, title,
      description: 'Drag the incident ray in glass. Both angles are measured from the normal.',
      formula: String.raw`n_1\sin\theta_i=n_2\sin\theta_t`
    }, marker => [
      rect(28, 159, 300, 105, {...ink.shade, 'fill-opacity': .09}),
      line(28, 159, 328, 159, ink.axis),
      line(174, 55, 174, 264, ink.dash),
      MathLabel(String.raw`\mathrm{Air}\;(n_2=1.0)`, 89, 90, 14),
      MathLabel(String.raw`\mathrm{Glass}\;(n_1=1.5)`, 77, 253, 14),
      Vector(incident, pivot, marker, {...ink.blue, 'data-ray': 'incident'}),
      Vector(pivot, reflected, marker, {...ink.orange, 'data-ray': 'reflected'}),
      ...(totalInternalReflection ? [] : [
        Vector(pivot, endpoint(transmittedDegrees, 99, 1, -1), marker,
          {...ink.green, 'data-ray': 'transmitted'})
      ]),
      MathLabel(incidentLabel(incidentDegrees.toFixed(1)), 418, 125, 19, {color: ink.blue.stroke}),
      totalInternalReflection
        ? MathLabel(String.raw`\substack{\text{Total internal}\\\text{reflection}}`, 418, 167, 19)
        : MathLabel(transmittedLabel(transmittedDegrees.toFixed(1)), 418, 171, 19, {color: ink.green.stroke})
    ]);
    return {...scene, handles: [{
      parameter: 'angle',
      at: incident,
      fromPoint: ([x, y]) => x === pivot[0] && y === pivot[1] ? angle
        : Math.atan2(pivot[0] - x, y - pivot[1]) * 180 / Math.PI
    }]};
  }
};
