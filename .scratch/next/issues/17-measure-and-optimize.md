# 17. Measure and optimize

Status: needs-triage

Blocked by: 16

Profile cold and warm generation, interaction latency, animation payloads and revision recovery. Address the largest measured bottleneck first. Compare with the preserved baseline on the same host. Keep JavaScript unless evidence justifies a separate migration decision.

- [ ] Demonstrate the outcome at the agreed public interface.
- [x] Record results, limitations and a reproducible check under the [cycle plan](../plan.md).

## Comments

Repeated generation and recovery measurements are recorded. Chromium drag frame intervals are in drag.json. Static recovery p95 remains above the reference. See the [cycle report](../report.md).
