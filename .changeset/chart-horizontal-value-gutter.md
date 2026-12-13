---
"@hjmds/design-contracts": patch
"@hjmds/react": patch
"@hjmds/react-native": patch
---

Size a horizontal BarChart's right gutter to its widest `showValues` label instead of a fixed 48px, so a long value such as "1시간 30분" past the longest bar is no longer cut off.
