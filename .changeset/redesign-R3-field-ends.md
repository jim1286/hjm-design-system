---
"@hjmds/react-native": minor
---

The glyph at the end of a field now stops at the field's inset, as far from the frame as the text on the other side. `SearchField` (clear, busy), `PasswordField`, `Combobox`, `DatePicker` (clear) and the `NumberField` steppers each drew it at a different distance, between 12 and 28. Touch targets keep 44 and reach into the inset.

- `Combobox` shows a down arrow while it is empty; touching it opens the sheet.
- `TimePicker` shows a clock at the start of its closed field, like the calendar on `DatePicker`. The chosen row of its list is outlined like the wheel's centre row, without a grey fill.
