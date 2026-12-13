# 04. Deliver a moving perpendicular

Status: ready-for-agent

Blocked by: 01, 03

Reproduce the rejected construction from the opening example. Try a minimal extension to existing named geometry and one alternative on an isolated prototype. Compare ambiguity, edit locality, token cost and failure messages on equivalent inputs. Implement the simplest viable option. Verify the foot, distance, section and editable export after a drag, during playback and after reopening.

- [ ] Demonstrate the outcome at the agreed public interface.
- [ ] Record results, limitations and a reproducible check under the [cycle plan](../plan.md).

## Prototype

The isolated prototype on branch prototype/moving-foot compares a live dependency with an extra follow instruction. The dependency alone has one source of truth. At coincidence distance is zero and the segment collapses. At opposite tangency it reverses without flipping the projected point. Reuse foot and calculate from the moving plane at every phase, including after a source edit. Previously the same valid request was rejected.
