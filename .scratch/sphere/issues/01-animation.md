# Standalone animation and orbit

Type: prototype
Status: resolved
Assignee: Codex

## Question

How accurately can an offline, script-free SVG animate a projected sphere section, including near the poles?

## Answer

The fixed camera prototype uses 193 synchronized height and radius keys over six seconds, covering ±0.99 R. See local branch prototype/sphere-motion, sdk/sphere-prototype.html. Generate with figure(initial,true). The initial attributes define the fallback. The existing direct SVG validator was left intact.

Offline Chromium 149 played the document and produced different image captures 350 ms apart. The first export took 4,910 bytes, with a mean string generation time of 0.232 ms across 500 warm calls excluding rendering. Sampling transform matrices at 3,841 evenly spaced instants using pauseAnimations and setCurrentTime gave a maximum observed absolute error below 0.000366 R against √(R² − h²). Adjacent radius samples differed by at most 0.001406 R. This does not measure raster accuracy or frame delivery. Exact poles in motion and other browsers remain unverified.

The interactive HTML uses JavaScript. Rotation and zoom preserved height. Tomás approved continuous orbit through the south pole in 2dedad0.
