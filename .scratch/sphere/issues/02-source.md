# One description for three outputs

Type: prototype
Status: resolved
Assignee: Codex
Blocked by: 01

## Question

How short can a description and a subsequent radius annotation be without duplicating geometry?

## Protocol

Compare ordered recipe JSON, cut(S(R),h) and intersect(S(R),plane(z=h)) without spaces. S is sphere or cylinder. R is 1 or 2. Height is an integer in [−R,R]. An optional .radius suffix or JSON show field marks the section radius. The solid and plane determine the section, which determines the annotation. No recursion or unbound names. A sphere ends in a point and a cylinder in a cap circle. Compare by solid, size, height and mark with common camera, controls, animation and styling.

## Answer

Local branch prototype/section-language, 830a741, sdk/section-prototype.html. Enumerating all 96 strings gave 32 equivalence classes with identical static SVG within each. The cut expression was the unique o200k_base minimum in every class. For sphere R=2, h=1 the three input costs were 14, 8 and 12 tokens, or 18, 9 and 13 with the mark. Cylinder JSON costs one more token. Literal insertion costs 5 tokens for JSON and 1 for the suffix. Full retokenization can merge tokens. The shared guide cost 66 tokens:

    R in 1,2. Integer h from -R to R. S is sphere or cylinder. JSON: {"kind":"S-section","radius":R,"height":h}, optional "show":"radius". Or cut(S(R),h) or intersect(S(R),plane(z=h)), optional .radius. No spaces.

Offline Chromium 149 opened six marked exports. Radius scale started at 0.86603 for the sphere across modes, reaching 1 after dragging to center or advancing 0.5 s. Cylinder scale remained 1. Use figure(initial), interactive(initial) and figure(initial,true) to export from the source camera.

This finite recognizer establishes neither universal optimality nor model comprehension. The SDK does not yet support this notation. Keep horizontal cut as a candidate shorthand.
