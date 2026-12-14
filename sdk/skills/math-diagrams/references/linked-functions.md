# Linked functions

Start with the relationship. Leave labels off unless a symbol or value helps the reader. These examples use radians, explicit multiplication and the same bounded arithmetic as other experiments.

| Source | What moves |
| --- | --- |
| `polar(cos(3*t)).symbols()` | Drag the signed radius trace or its point on the rose. The dotted ray follows the positive direction even when the point lies opposite. |
| `oscillation(cos(t/2),7*t/2,15)` | Sweep across the sum of two equal cosine terms at angular frequencies 3 and 4. Both signed envelopes are drawn. |
| `oscillation(exp(-t/6),3*t,15)` | Compare the displacement with the exponential envelopes. |
| `gaussian(0,1).symbols()` | Follow the normalized density from four standard deviations below the mean to four above. |
| `gaussian(0,1,1).details()` | Drag either endpoint of the central interval. The other mirrors it about the mean. |
| `derivative((x^3-3*x)/2,-2.2,2.2).details()` | Drag the input in either view. The tangent and derivative point use the same symbolic slope. |
| `derivative(x^3-3*x,-2.08,2.08).extrema().details()` | Mark interior sign changes of the derivative and label uncrowded extrema. |

For a polar curve the optional second argument is the ending angle, defaulting to 2*pi. The left trace selects any branch. The right view searches close to the current parameter to keep the point on its branch. For an oscillation the arguments are amplitude A(t), phase φ(t) and end time. The ordinate is A(t) cos(φ(t)). Use smooth bounded expressions. A 640-segment trace checks detected poles and rapid phase changes. Narrow features between samples can escape detection.

Gaussian arguments are the mean, standard deviation and optional maximum central half width in standard deviations, up to four. With that third argument the still and initial interactive view show the full requested interval. Playback grows from zero to the requested width. Simpson integration estimates the central mass. The horizontal axis is framed relative to the mean and deviation.

Derivative plots use independent vertical scales. Choose a smooth expression with numeric exponents. The optional extrema overlay brackets derivative sign changes on 400 intervals and refines the roots. Close roots can be missed. Horizontal inflections and endpoints are excluded. At most sixteen extrema are supported. Coordinate labels use four significant digits.

Open an interactive SVG as its own document. Drag to seek, press Space to play or pause, and use the arrows to step. Shift gives fine steps and Control with Shift gives coarse steps. Home restores the initial view and End seeks to the last sample. Play at the end restarts the motion. The animated SVG plays once without scripts. The source remains editable in a portable revision.
