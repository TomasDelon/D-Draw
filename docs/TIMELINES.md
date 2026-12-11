# Animate a parameter

After `npm run build`, run this example from the project root as an ES module. Open the generated SVG as a browser document and press **Play**. An image viewer shows the starting illustration.

```js
import {writeFileSync} from 'node:fs';
import {interactiveSVG} from './Math-Diagrams-interactive.mjs';

const timeline = {
  duration: 4,
  tracks: {a: [1.5, -1.5, 1.5]},
  easing: 'cosine'
};
writeFileSync('tangent.svg', interactiveSVG('tangent', {}, {timeline}));
```

The point moves along the parabola. Its horizontal coordinate follows \(a(t) = 1.5\cos(2\pi t)\), where \(t\) is elapsed time divided by the duration. The tangent slope \(2a(t)\) takes the values 3, 0, −3 and 0 at seconds 0, 1, 2 and 3.

## Choose tracks

Each track names a parameter from `describeInteractive(id).parameters`. Give it at least two values. The keyframes span the full duration at equal intervals. A second track can use a different number of keyframes.

```js
const motion = {
  duration: 6,
  tracks: {apexX: [1, 4, 1], apexY: [2, 4, 3, 2]},
  easing: 'cosine',
  loop: true
};
const triangle = interactiveSVG('triangle-study', {}, {timeline: motion});
```

- The poster and Reset use each track’s first keyframe unless you supply an explicit starting value. Playback samples the tracks at the current playhead.
- Set `duration` in seconds. It defaults to 4. The default easing is `'linear'`. The `'cosine'` option slows movement at both ends of each interval.
- Continuous tracks interpolate directly. Integer tracks respect the catalog step. Enum tracks switch to the nearest keyframe at each midpoint.
- `loop` and `autoplay` default to `false`. Use matching endpoints to loop smoothly. Reduced-motion preferences suppress automatic playback. Hiding the document pauses playback.
- Unknown parameters and out-of-range keyframes fail at export. If a combination of valid values breaks a construction during playback, playback stops at the last valid frame.

## Control playback

Drag the time slider or focus it and use the keyboard. Arrow keys move by 1%, Page Up and Page Down by 10%. Home and End seek to the endpoints. Space or Enter toggles playback. Escape cancels an active scrub or pauses playback.

The SVG document exposes `document.documentElement.mathDiagrams.timeline` when a timeline is present. Call `play()`, `pause()`, `replay()` or `seek(t)`. The read-only properties `progress` and `playing` report the normalized playhead and playback status. A seek outside [0, 1] returns `false`.

A continuous playback or scrub creates a single undo entry when state changes. Manual parameter edits pause playback and keep the playhead. When playback resumes, tracked parameters follow their tracks again. Snapshots include progress. Restoring a snapshot leaves playback paused. The player restores full geometry after a scrub or pause on components with adaptive previews.

## Reuse the motion in an export

Pass the same authoring object to `normalizeTimeline(timeline, describeInteractive('tangent').parameters)`. Its result is ready for `sampleTimeline(normalized, t)`, which returns a parameter patch for any normalized time in [0, 1]. Both functions are exported by `Math-Diagrams-interactive.mjs`.

Run `node checks/interactive-media.mjs` with FFmpeg, its librsvg decoder and ffprobe available. It writes an SVG poster, a 1040 × 600 PNG and a four-second GIF in `output/timeline-check/`. It checks all 80 frame timestamps, decodes four frames and verifies their contact points and tangent lines against the expected slopes.
