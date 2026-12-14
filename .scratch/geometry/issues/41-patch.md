# 41 · Edit a mathematical object by intent

Status: ready-for-agent

**Blocked by** [13](13-edit.md), [18](18-objects.md)

## What to build

Let another AI identify an object by role, change one relationship, add a construction and undo the edit.

## Acceptance criteria

- [ ] Compare direct source edits with a structured patch. Check the semantic diff and unchanged objects across regeneration.
- [ ] Reject stale revisions and ambiguous targets. Preserve hand edits separately and show conflicts before any replacement.
- [ ] Record the source, reproduction steps, evidence and any remaining limits in the [delivery plan](../plan.md).

## Comments
