# Held-out task sheet

Use D Draw source alone. Give each task an original and an edited source.
Keep earlier requirements after the change. Use no manual SVG and no lookup
of named examples. No legends. Write one JSON array in task order.
Each object has string properties "first" and "edit". Use an empty string
for an omission. Do not retry or use compiler feedback.

1. Interactive deterministic automaton. States A and B. Start and accept
   only A. Toggle on x and stay in the same state on y. Run yxxy, with a
   linked table. Edit the word to yyxy.
2. Interactive molecule. Place O at the origin and H1 and H2 at (-1,-1)
   and (1,-1), with single bonds to O. Give oxygen two lone pairs, zero
   implicit hydrogens, and depth .4. Show the linked views. Edit the
   depth to .7. These are illustrative coordinates.
3. Interactive planar construction. A=(0,0), B=(10,0). Point P must slide
   on AB starting at x=6 and be restricted to 3 through 8. Q is P rotated
   90 degrees counterclockwise about A. Draw AB, AP and AQ. Edit the
   starting x to 4, retaining both limits.
4. Static section. Cut a sphere of radius 13 by the horizontal plane at
   signed height -5 with a linked flat section. Change height to 12.
5. Interactive light ray. Draw mirror-only reflection in a single
   medium with refractive index 1. Start at 20 degrees incidence from
   the normal, sweep to 55 degrees. Change the start to 35 degrees.
6. Static signal. Convolve exp(-t^2) and exp(-t^2), integrating on [-5,5],
   showing the result on [-2,2] at 80 sample intervals with 256 trapezoids.
   Change only the second function to exp(-2*t^2).
