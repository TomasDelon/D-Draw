# Compact geometry trial

15 of 17 first attempts compiled. The final SVGs and matching JSONs passed CLI revision verification. I sampled the geometry and motion phases with the CLI. Browser rendering, drag gestures, keyboard behavior and fallback appearance remain unverified.

| Task | First compile | Correction and caveats |
|---|---|---|
|01|Yes|Computed AC fraction manually. X = (−0.5, 1.5).|
|02|Yes|Computed O and decimal approximation to √5 manually.|
|03|Yes|Used known incenter and radius. Foot on hypotenuse is (1.6, 1.8).|
|04|Yes|Horizontal tangent at (1, 3).|
|05|Yes|Manually computed intersection ordinates ±√5 to ten decimals.|
|06|No|Rotation required a fixed center even for a midpoint of constants. Used shift by (−1, 1) from M instead.|
|07|Yes|Locked to segment. P starts at A and coincides with B halfway. The two labels use different sides at each endpoint.|
|08|Yes|Locked 180° swing with trace. P and H coincide at endpoints including poster.|
|09|Yes|Locked horizontal track within taller box. G moves from (−1, 2/3) to (1, 2/3).|
|10|No|Compiler rejected nested inversion even with a very narrow drag box. Used three updating altitude segments. Their crossing is the orthocenter, initially (1, 1). The drag box keeps all triangles acute. No separately addressable or labeled H.|
|11|Yes|Used midpoint of equal length rays to define the 30° line.|
|12|Yes|Exterior square corners computed manually.|
|13|Yes|Only G labeled.|
|14|Yes|Rotated unit vector around origin.|
|15|Yes|Removed labels in correction to avoid collisions at mirror crossings. Animated mode loops, so one revolution per cycle. A strict one-shot stop is unavailable in documented compact syntax.|
|16|Yes|Dashed trail is the full fixed path. Round trip repeats every four seconds.|
|17|Yes|T = (1, 0).|
