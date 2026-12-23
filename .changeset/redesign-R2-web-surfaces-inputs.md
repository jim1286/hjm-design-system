---
"@hjmds/react": minor
---

The web renderer follows the redesigned contracts: one press, one field frame and one overlay transition shared by every part.

- `Card` rests on a hairline without a shadow. A `List` inside it draws no frame, and its first and last row share the card's padding. A raised `Surface` draws a line only where its shadow is not visible.
- `Button`, `IconButton`, `Chip` and cards press with the shared scale and tint. `BottomCTA` and a screen footer fade into the ground only while content continues below.
- Glyphs at the end of a field stop at the field's inset; the targets keep their size. `TimePicker` opens from a clock and outlines the chosen row. `ChoiceRow` shows a down arrow unless `trailing` replaces it.
- A chosen `chips` option of `Checkbox`, `Radio` and their groups carries the same check as `Chip`. An idle `ToggleGroup` item has the default outline. `Rating` stars no longer sit in boxes.
- `Agreement` places every full-text link of a group alike: at the row's end while all fit, otherwise all under their labels.
- `Calendar` fills its column, centres the day and accepts `isMarked`. `Select` and `Combobox` rows are 48 in a comfortable list.
- `BarChart` resting bars are opaque. In a comment row the like always comes last. An album page that is loading or failed has an outline. An info `Notice` is tinted as lightly as the other tones.
- The radio of a `SegmentedControl` option covers the whole option. Browser tests should press the radio by role instead of its text.
- `Agreement` places its full-text links in the server's markup, so they no longer move after hydration.
- `PasswordField` keeps capitalisation, correction and spelling checks off while the password is shown.
