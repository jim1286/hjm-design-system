---
"@hjmds/react-native": patch
---

- `Agreement` places every full-text link the same way: at the row's end while all labels and links fit on one line, otherwise all under their labels, starting where the label text starts. Rows used to wrap one by one against a reserved 70% label width, even with room left.
- `TagsInput` text sits on the same line as its tags on iOS.
- Selected chips of `CheckboxGroup`, `RadioGroup`, `Checkbox` and `Radio` (`presentation="chips"`) carry the check of a selected `Chip`. `indicator="none"` leaves it out.
- `PasswordField` `size="large"` uses its 20 inset, as Web does.
