---
"@hjmds/react-native": patch
---

- `PasswordField` (and `PasswordRulesField`) keeps a Latin keyboard on iOS after the password is shown. A product's `keyboardType` still wins. Android is unchanged.
- The `TimePicker` sheet starts with the handle alone, as `DatePicker`'s does, instead of a row holding only a close button. The handle and the backdrop are the close buttons for screen readers, named by `labels.cancel`.
