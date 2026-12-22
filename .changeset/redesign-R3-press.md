---
"@hjmds/react-native": minor
---

Pressing a control now answers with motion as well as colour. `Button`, `IconButton`, `Chip`, `ActivityChip`, `ToggleGroup`, `AuthProviderButton`, `ImageChoiceGroup`, `ColorPicker` swatches and radio/checkbox cards shrink their face slightly and spring back; the touch target keeps its size. The amount comes from `pressScale` and `spring`. Reduced motion, a disabled control and a pending button keep only the colour. `Button` and `IconButton` take `pressMotion="none"` for anything tapped in quick succession. Choice cards inside a scroller wait 70 ms before they answer and let go once the finger travels 8 pt, so an `onPressIn` on such a card arrives that much later.

A pending `Button` fades its label into the spinner and then into the completion mark, and its width never changes. A loading `IconButton` now reports `disabled` with `busy`, as `Button` does.
