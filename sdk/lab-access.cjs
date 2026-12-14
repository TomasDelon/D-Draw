'use strict';

function describe(frenet, o) {
  const number = value => value == null ? 'unavailable' : String(Number(value.toPrecision(5)));
  const point = o.point ? 'Point (' + o.point.map(number).join(', ') + ').' : 'Point unavailable.';
  const location = frenet
    ? 'Parameter t ' + number(o.parameter) + '.'
    : 'Parameters u ' + number(o.u) + ', v ' + number(o.v) + '.' +
      (o.boundary.length ? ' Domain boundary. ' : ' ') +
      'Stage ' + (o.stage + 1) + ' of 3.';
  const result = frenet
    ? 'Curvature ' + number(o.curvature) + '.'
    : 'Directional slope ' + number(o.directionalSlope) + '.' +
      (o.sectionSides ? ' Section extent ' + o.sectionSides + '.' : '');
  return [location, point, result, o.diagnostic?.replace(' · ', '. ')].filter(Boolean).join(' ');
}

function interact(source, settings, make, tools, initialPhase, describe) {
  const root = document.currentScript.ownerSVGElement;
  const view = root.querySelector('[data-lab]');
  const status = root.querySelector('[role=status]');
  const resetButton = root.querySelector('[role=button]');
  const initialView = root.getAttribute('viewBox');
  const api = tools(...settings);
  const model = make(source, api);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const frenet = view.getAttribute('data-lab') === 'frenet';
  let phase = initialPhase, state = {}, gesture, request, stamp;
  let frame = model.frame(phase, state);

  // At an undefined starting point, the model has no projected curve handle.
  const parameterDomain = frenet ? frame.handles[0]?.domain ??
    api.args(source.slice(source.indexOf('(') + 1, -1)).slice(3, 5).map(field => api.expr(field, [])()) : null;

  root.mathDiagram = { snapshot: () => JSON.parse(JSON.stringify({
    observations: frame.observations, handles: frame.handles
  })) };

  function updateDescription(message) {
    const description = describe(frenet, frame.observations) + (message ? ' ' + message : '');
    if (status.textContent !== description) status.textContent = description;
  }

  function draw() {
    frame = model.frame(phase, state);
    view.innerHTML = frame.svg;
    root.setAttribute('data-phase', phase);
    updateDescription();
  }

  function stop() {
    if (request === undefined) return;
    cancelAnimationFrame(request);
    request = stamp = undefined;
    status.setAttribute('aria-live', 'polite');
  }

  function tick(now) {
    if (stamp !== undefined) phase = (phase + Math.min(100, now - stamp) / 6000) % 1;
    stamp = now;
    draw();
    request = requestAnimationFrame(tick);
  }

  function togglePlayback() {
    if (motion.matches) {
      stop();
      updateDescription('Playback is paused for reduced motion.');
      return;
    }
    if (request !== undefined) {
      stop();
      updateDescription('Playback paused.');
      return;
    }
    // Return the independent parameters to the authored timeline.
    delete state.parameter;
    delete state.u;
    delete state.v;
    delete state.angle;
    status.setAttribute('aria-live', 'off');
    request = requestAnimationFrame(tick);
  }

  motion.addEventListener('change', () => {
    if (motion.matches) {
      stop();
      updateDescription('Playback is paused for reduced motion.');
    } else updateDescription();
  });

  function endGesture() {
    if (!gesture) return;
    const { id } = gesture;
    gesture = null;
    if (root.hasPointerCapture(id)) root.releasePointerCapture(id);
    root.removeAttribute('data-gesture');
    root.style.cursor = 'grab';
  }

  function reset() {
    stop();
    endGesture();
    root.setAttribute('viewBox', initialView);
    state = {};
    phase = initialPhase;
    draw();
  }

  function activateReset() {
    reset();
    root.focus();
  }
  resetButton.onclick = event => {
    if (event.pointerType !== 'touch') activateReset();
  };
  resetButton.onpointerup = event => {
    if (event.pointerType === 'touch' && event.isPrimary && resetButton.contains(document.elementFromPoint(event.clientX, event.clientY))) {
      activateReset();
    }
  };
  resetButton.onkeydown = event => {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault();
    event.stopPropagation();
    activateReset();
  };

  root.onpointerdown = event => {
    if (gesture || event.button !== 0 || resetButton.contains(event.target)) return;
    const matrix = root.getScreenCTM();
    const pointer = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    let handle, closest = Infinity;
    if (!event.shiftKey) {
      for (const candidate of frame.handles) {
        const [x, y] = candidate.at;
        const screen = new DOMPoint(x, y).matrixTransform(matrix);
        const distance = Math.hypot(event.clientX - screen.x, event.clientY - screen.y);
        const hits = Math.hypot(pointer.x - x, pointer.y - y) <= candidate.hit ||
          event.pointerType === 'touch' && distance <= 22;
        if (hits && distance < closest) {
          handle = candidate;
          closest = distance;
        }
      }
    }
    const [x, y] = handle?.at ?? [pointer.x, pointer.y];
    const action = handle?.action ?? 'orbit';
    event.preventDefault();
    stop();
    root.focus();
    root.setPointerCapture(event.pointerId);
    root.setAttribute('data-gesture', action);
    root.style.cursor = 'grabbing';
    gesture = {
      x, y, state, t: phase, shift: action === 'orbit', id: event.pointerId,
      offsetX: x - pointer.x, offsetY: y - pointer.y
    };
  };

  root.onpointermove = event => {
    if (gesture?.id !== event.pointerId) return;
    const pointer = new DOMPoint(event.clientX, event.clientY).matrixTransform(root.getScreenCTM().inverse());
    state = model.drag(pointer.x + gesture.offsetX, pointer.y + gesture.offsetY, state, phase, gesture);
    draw();
  };

  root.onpointerup = root.onpointercancel = root.onlostpointercapture = event => {
    if (gesture?.id === event.pointerId) endGesture();
  };

  root.onkeydown = event => {
    const { key } = event;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (key === 'Home') reset();
    else if (gesture) return;
    else if (key === ' ') {
      if (!event.repeat) togglePlayback();
    } else if (key.toLowerCase() === 'g') {
      stop();
      state = model.advance(state, phase);
      draw();
    } else if (!frenet && (key === '[' || key === ']' || key === '{' || key === '}')) {
      stop();
      const [x, y] = frame.observations.direction;
      const sign = key === '[' || key === '{' ? -1 : 1;
      state = { ...state, angle: Math.atan2(y, x) + sign * Math.PI / (event.shiftKey ? 180 : 18) };
      draw();
    } else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) {
      stop();
      const o = frame.observations;
      const axis = frenet ? 'parameter' : key === 'ArrowLeft' || key === 'ArrowRight' ? 'u' : 'v';
      const [lo, hi] = frenet ? parameterDomain : o.domain[axis];
      const sign = key === 'ArrowRight' || key === 'ArrowUp' ? 1 : -1;
      const span = hi - lo;
      const value = o[axis] + sign * span / (event.shiftKey ? 200 : 20);
      // Snap arithmetic residue so a full set of steps reaches the exact boundary.
      const tolerance = 32 * Number.EPSILON * span;
      const bounded = value <= lo + tolerance ? lo : value >= hi - tolerance ? hi : value;
      state = { ...state, [axis]: bounded };
      draw();
    } else return;
    event.preventDefault();
  };
}

function render({ name, title, body, frame, t, source, settings, make, tools, api }) {
  const program = ';(' + interact + ')(' + JSON.stringify(source) + ',' + JSON.stringify(settings) + ',' + make + ',' + tools + ',' + t + ',' + describe + ');';
  const instructions = (name === 'frenet'
    ? 'Arrow keys move along the curve.'
    : 'Left and right change u. Up and down change v. Bracket keys turn the section direction.') +
    ' Hold Shift for fine steps. Drag a handle to move it. Drag the background to orbit. G cycles guides. Space toggles playback when motion is allowed. Home or Reset restores the figure.';
  const description = describe(name === 'frenet', frame.observations);
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 360" role="group" aria-labelledby="local-title" aria-describedby="local-help local-status" tabindex="0" style="touch-action:none;cursor:grab;user-select:none">' +
    '<title id="local-title">' + title + '</title><rect width="720" height="360" fill="' + api.bg + '"/>' +
    '<g stroke-linecap="round" stroke-linejoin="round" data-lab="' + name + '">' + body + '</g>' +
    '<desc id="local-help">' + instructions + '</desc>' +
    '<text id="local-status" role="status" aria-live="polite" aria-atomic="true" x="-10000" y="-10000">' + description + '</text>' +
    '<style>svg:focus-visible,[role=button]:focus-visible{outline:2px solid ' + api.ink + ';outline-offset:-2px}</style>' +
    '<g role="button" aria-label="Reset figure" tabindex="0" style="cursor:pointer">' +
    '<rect x="12" y="12" width="72" height="44" rx="5" fill="' + api.bg + '" stroke="' + api.ink + '"/>' +
    '<text x="48" y="34" text-anchor="middle" dominant-baseline="central" fill="' + api.ink + '" font-size="13" font-family="sans-serif">Reset</text></g>' +
    '<script><![CDATA[' + program.replaceAll(']]>', ']]]]><![CDATA[>') + ']]></script></svg>';
  return { svg, observations: frame.observations, id: 'lab-' + name, title };
}

module.exports = { render };
