---
"@hjmds/react-native": minor
---

The selection mark of `Tabs` and of `BottomNavigation` (tile and capsule) slides to the next destination. `Tabs` takes `selectionMotion="none"` for the immediate switch. `Accordion` and `Collapsible` open by their own height instead of a `LayoutAnimation` of the whole app, with one turning chevron. `Steps` draws the current step and the reached line in the brand colour.

- A loading placeholder of `ScreenLayout` and `CompositionLayout` stays invisible for 200 ms, then shows for at least 300 ms and crossfades, so content may arrive up to 300 ms later once it was shown.
- `Calendar` takes `isMarked` and draws the dot under the number without growing the row. Dots drawn through `renderCellContent` should move to it.
- Stacked `BarChart` segments round only the outer end and leave a thin gap; horizontal bars with values draw no grid lines. `ChartLegendItem` takes `outlineColor`, which `ProportionBar outlined` uses.
- `CommentThreadRow` accepts a plain string body, and its like count stays on one uncut line.
- Titles apply the letter spacing of their type step.
