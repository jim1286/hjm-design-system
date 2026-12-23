---
"@hjmds/design-contracts": minor
"@hjmds/react-native": minor
---

- `SwipeDeck` `actions[].icon` and `undoIcon` accept a Lucide component (`icon: Heart`). HJM draws it in the button's content colour and, in the direction hint, in the pill's. Elements still work and keep their own colour. The direction buttons now stand in the middle of the deck beside either undo presentation.
- An input `Rating` draws bare stars like the read-only one, without an outline around each. The 44 radio targets stay. The read-only score text is centred on the stars at `medium` too.
- `ChoiceRow` ends with the down arrow of a closed `Select`. `trailing` replaces it and `null` leaves the end empty.
- `ToggleGroup` follows `Chip`: idle items take `border.default` and a medium label, pressed ones `selection.border` and a semibold label (`toggleGroupRecipe.idle.fontWeight`, `pressed.fontWeight`).
