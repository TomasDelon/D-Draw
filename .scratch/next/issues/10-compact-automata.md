# 10. Compact automata

Status: completed

Blocked by: 01, 03

Reuse the existing graph work. Produce a portable, editable two-state automaton with compact spacing, short loops, clear reciprocal transitions and explicit acceptance markers. Add a third state without redrawing the first two. Verify labels and transition semantics.

- [x] Demonstrate the outcome at the agreed public interface.
- [x] Record results, limitations and a reproducible check under the [cycle plan](../plan.md).

## Comments

The graph tests check state stability, loop clearance, transitions and acceptance markers. See the [cycle report](../report.md).
