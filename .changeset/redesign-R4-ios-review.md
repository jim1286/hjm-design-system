---
"@hjmds/design-contracts": minor
"@hjmds/react-native": minor
---

Corrections from the first iOS captures of the redesign.

- `Calendar` (`medium`) draws a 40 circle in the middle of its unchanged 44 target, and a marked day's dot sits closer to its number.
- `List appearance="filled"` and `QuickActions` tiles draw the same 1pt line as `Card`.
- A `List` that is the first or last content of a padded `Card` or `Surface` overlaps its outer row padding with the card's. Rows keep their height and target.
- `ProportionBar` picks segment icon colours at 3:1, white first. Do not draw text on a segment.
- `BarChart` bars out of focus are opaque (`resolveChartRestFill`), so grid lines no longer show through.
- `CommentThreadRow` always ends on the heart: product `actions` and the menu stand before it. Remove `edge="end"` from a control passed as `actions` that no longer ends the row.
- `Tabs appearance="gooey"` draws a 3pt line (`tabsRecipe.gooeyIndicatorHeight`), was 6.
- A loading or failed `mediaAlbum` page draws an outline in the photo's shape, and the time beside an album centres on its page controls.
- Chart plots leave room for the focus ring at the edges (9, was 8). The `PieChart` exclusion legend uses the shared checkbox mark on the legend's edge.
- `Notice tone="info"` mixes the brand colour at the same 10% as the other tones.
