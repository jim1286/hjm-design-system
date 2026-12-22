---
"@hjmds/react-native": minor
---

Every one-line input shares one frame: 48 high, 16 inside, one resting outline. `TextField`, `Select`, `Combobox`, `NumberField`, `DatePicker`, `TimePicker` and `TagsInput` read it from `fieldFrameContract`, so screens that lined another element up with the old 44 height need the new one. Focus and error are drawn by a ring over the frame that fades in 120 ms, and nothing moves.

- An error on `Field` also reaches the frame of the HJM input inside it.
- One-line text on iOS sits in the middle of the frame again; `lineHeight` on a one-line `UITextField` pushed it down.
- `Combobox` puts the same query editor at the top of its sheet, because the sheet covers the field. Opening it by touch moves focus there; opening it by typing does not, so a Korean syllable being composed is not cut.
- `NumberField` drops the dividers, uses Lucide `Minus`/`Plus`, and repeats while a stepper is held (`numberFieldRecipe.stepper.hold`). It stops on release and at either end.
