# D Draw · One figure, three outputs

## Destination

Choose a compact mathematical description for a moving sphere section. A second author must be able to edit it and regenerate static, interactive and animated SVG.

## Notes

Use wayfinder and prototype with the [glossary](../../GLOSSARY.md). See the [milestones](../beta/plan.md). Keep existing APIs, GIF and design profiles. Keep optional annotations off and move labels smoothly. Use offline automatic animation without JavaScript. The earlier JavaScript player for heights [0, 0.8, 0] over four seconds weighed 1,723,188 bytes and has different features. See local branch research/svg-animation, docs/research/svg-animation.md.

## Decisions so far

- [Standalone animation](issues/01-animation.md) works with two synchronized transforms. Continuous orbit was approved.
- [One description](issues/02-source.md) found a unique shortest form within a finite comparison.
- [Source recovery](issues/03-edit.md) verified both delivery paths and identified loss cases.
- [Beta direction](issues/04-choice.md) approved for independent implementation.

## Not yet specified

Which relationships beyond horizontal sections justify new syntax, and which rendered edits should become explicit source operations.

## Out of scope

Replacing the renderer, migrating languages or building an orchestration service for this experiment.
