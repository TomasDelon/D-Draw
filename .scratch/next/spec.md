# Scientific authoring cycle

Status: ready-for-human

## Problem statement

A valid SVG can still illustrate the wrong mathematical relationship. An AI author needs inexpensive discovery, a small source, reliable constraints, and a way to edit and check the result across viewers.

## Solution

Follow the [approved plan](plan.md) and its four internal checkpoints. Use the existing offline compiler and shared design profile. Preserve all earlier revisions.

## User stories

1. As a creator, I want to preserve the baseline so that existing work remains usable.
2. As a creator, I want to freeze the evaluation so that I can judge progress fairly.
3. As a creator, I want to measure the existing workflow so that I can see the cost of each correction.
4. As a creator, I want to deliver a moving perpendicular so that the geometry remains perpendicular while I drag.
5. As a reader, I want to constrain independent controls so that a slider stays on its segment.
6. As a reader, I want to keep dependent geometry valid so that undefined intersections cannot mislead me.
7. As a reader, I want to make diagrams readable throughout motion so that I can follow labels without jumps.
8. As a reader, I want to improve spatial views so that I can see either side of the plane.
9. As a reader, I want to match output modes so that the same state means the same thing in each viewer.
10. As a creator, I want to draw compact automata so that my two-state example is legible.
11. As a creator, I want to draw networks so that I can revise edges independently.
12. As a creator, I want to calculus and physics so that I can demonstrate changing relationships.
13. As a creator, I want to plot observations and distributions so that I can verify values and units.
14. As a creator, I want to reuse appearance and composition so that a collection shares its design.
15. As a creator, I want to retrieve only what is needed so that the model reads only relevant examples.
16. As a creator, I want to personalize existing work so that another author can recover and revise the source.
17. As a creator, I want to measure and optimize so that figures stay small and responsive.
18. As a creator, I want to qualify the candidate so that I can use the offline package with confidence.

## Implementation and testing decisions

Use named relationships, bounded data and the existing CLI, numerical sampler, revision verification, portable editor and browser exports. The [plan](plan.md) sets acceptance targets, approved public test interfaces and exclusions. Record deviations before changing direction. Distinguish generated attempts from assisted fixtures.
