---
"@hjmds/react-native": minor
---

`SegmentedControl` and the choice cards slide their selection mark by default. The mark is placed without motion on the first render, a second tap redirects it at its current speed, and `selectionMotion="none"` keeps the immediate switch. `SegmentedControl` draws one brand thumb in a white groove, without the ring.

`Switch` draws the recipe track on iOS and Android instead of the platform control, so both platforms and the Web share 48 × 28 (`small` 44 × 26). `Slider` draws a single 4 pt track with a white thumb. A selection mark on a brand-filled card inverts its two colours so it stays visible.
