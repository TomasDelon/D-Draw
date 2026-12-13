# A. Preserve the baseline

**What to build:** Inventory root and SDK capabilities, examples and known failures.

**Blocked by:** Direction

**Status:** completed

- [x] Inventory root and SDK capabilities, examples and known failures.
- [x] Reproduce the orthogonal-projection mismatch against the original before changing references.

## Evidence

Compared all 68 default catalog digests in an archive of 8b3bf4c and at 265733d on Node 22. Both had exactly one mismatch, orthogonal-projection, actual 0ea51037f134422402faf00880d1efa0316634402951a33c056fe3fcd3991407. Preserve its fixture. Additional baseline includes 28 portable IDs, JSON examples, direct and hybrid routes, GIF, timelines and CLI revisions. See docs/DDRAW-PILOT.md.
