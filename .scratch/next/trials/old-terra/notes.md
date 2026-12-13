R21: Impossible: tangent at the pole is undefined. Empty first attempt.
R22: Corrected unsupported numeric label identifiers. The magnitude label is attached to the start, not directly to the arrow.
R23: Reflection and angle range work; initial incidence is 20 degrees rather than the specified 45 degrees because arc starts at its endpoint. Reflected-angle arc unavailable in this grammar.
R24: The flight retraces on return; trajectory and velocity are coupled. The peak occurs at phase .25.
R25: Corrected unsupported numeric identifiers. Follow-up changes the vectors, but the original text labels would become stale, so this edit is omitted.
R26: The restoring force is -2x; no spring graphic, and label grammar cannot express the requested equation.
R27: Incident ray and transmitted ray are drawn; angle is 30 degrees.
R28: Coordinates are rounded to four decimals.
R29: Directed edges share labeled point endpoints.
R30: Empty: loops and accepting-state rings are not supported by the compact drawing grammar.
R31: Draggable vertices carry edges.
R32: Label uses an underscore in Wet_ground.
R33: Directed tree.
R34: Directed layered graph.
R35: Axes and observations shown; numerical ticks and axis labels absent.
R36: Corrected line marks into filled bars; numerical ticks absent.
R37: Corrected empty attempt to a draggable final dot; overlapping observations may coincide as the control moves. Mean marker is placed on baseline.
R38: Corrected axis labels; Degrees_C substitutes for the degree symbol. Gap is preserved.
R39: Empty: a piecewise linear trajectory with the requested return is not supported by the compact motion grammar.
R40: Stacked duplicate observations and median shown; the baseline is only the segment from first to last point.
Commands: source ../.ddraw-import/env.sh; node checks/author-trial.cjs output/v2/extracted/sdk output/cycle/sealed/prompts.json output/cycle/old-terra/first.json output/cycle/old-terra/first
Corrections: node checks/author-trial.cjs output/v2/extracted/sdk output/cycle/sealed/prompts.json output/cycle/old-terra/fix.json output/cycle/old-terra/fix
Sample: node output/v2/extracted/sdk/generate-cli.cjs sample output/cycle/old-terra/first/R24.dd .5
