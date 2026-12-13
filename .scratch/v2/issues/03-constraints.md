# Constrained editing

Status: completed

Separate the reachable set from the animation schedule. Constrain dragging independently of playback, including keyboard and programmatic edits. Preserve free handles, previous lock behavior and analytic sampling.

## Evidence

The renderer and numerical validator share domains. [Browser evidence](../acceptance.txt) records 528 keyboard and pointer states plus twelve rejected edits.
