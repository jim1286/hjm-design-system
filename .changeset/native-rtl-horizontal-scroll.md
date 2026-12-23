---
"@hjmds/react-native": patch
---

In a right-to-left layout, scrolling chip rows (SegmentedControl, RadioGroup, CheckboxGroup, ShortcutRail) open at their first option, and a row that fits rests on the right. DataTable hides its edge fade at the last column instead of the first, and LineScore opens at the live period. LineScore, MatrixTable, ColorSwatchPicker and ReactionPicker follow the provider's direction without a parent that sets it.
