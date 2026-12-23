---
"@hjmds/react-native": patch
---

- `Combobox` options and section labels in the sheet start on the same line as the text of the sheet's field, and the chosen check ends on the line of its trailing icon. They used the 12 collection inset, 5 short of the field text. The extra 8 below the field is gone, leaving the sheet's own body gap.
