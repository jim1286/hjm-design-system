---
"@hjmds/design-contracts": patch
"@hjmds/react-native": patch
---

Sheet: dragging it as far as closes it puts the keyboard of its own field away while the finger is still down, so the keyboard no longer stands alone while the sheet goes behind it. The sheet stays under the finger meanwhile. A drag that comes back, or a refused close, keeps the sheet and does not raise the keyboard again.
