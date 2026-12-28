# Algorithms in motion

Open an interactive SVG on a dark background. Each scene snaps the dragged object to a discrete state. Home restores the initial state. The same source can answer a numerical query through `sdk.compileProgram(source)(0, inputs)`.

| Scene | Gesture and reading | Edit to try |
| --- | --- | --- |
| [Lower bound](lower-bound.dd) | Drag the gold target. Each row brackets the remaining indices from the inclusive left end to the exclusive right end. Compare the mint key with the target. An equal key moves the right end left. The gold gap marks the count of smaller keys. | Use seven sorted digits, for example `A=list(5,5,5,5,5,5,5)`. Move the target from 5 to 6. |
| [Stable merge](stable-merge.dd) | Drag the output row. The next two keys face each other. The arrow shows the current insertion. A precedes B on equal keys. An empty queue leaves a single choice. | Give each queue four sorted digits. Set both to `list(4,4,4,4)` and watch the colors in the output. |
| [Sliding window](rolling-sum.dd) | Move the gold frame. The dashed bracket spans the previous three bars. The red bar leaves and the mint bar enters. The two shared bars cancel from the update. | Replace the eight heights with digits from 1 through 9. Try equal bars three places apart. |
| [Euclid](euclid-tiles.dd) | Drag the lower edge vertically. Each division counts the squares of one color. Its remainder gives the next side length. When nothing remains, the final side divides both original lengths. | Set `a=20` or `a=22`. These widths fit the four division rows for every available height. |

The tests compare every state against independent calculations and repeat them with edited data. Run `node checks/atelier-computing.cjs --browser` from the D Draw root to include offline Chromium drags and Home resets at 350 pixels.
