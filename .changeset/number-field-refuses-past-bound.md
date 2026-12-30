---
"@hjmds/design-contracts": patch
"@hjmds/react": patch
"@hjmds/react-native": patch
---

NumberField keeps the number when a further digit would carry it past `max` (or a non-positive `min`), instead of replacing it with the bound. A replaced or pasted number still settles on the bound.
