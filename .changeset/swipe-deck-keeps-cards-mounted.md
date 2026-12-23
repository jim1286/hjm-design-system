---
"@hjmds/react-native": patch
"@hjmds/design-contracts": patch
---

`SwipeDeck` keeps a card mounted from the back of the deck until it has left, so photos no longer go blank when a card is committed, refused or undone in flight. State inside a card now survives the change of place too: follow `renderCard`'s `top` to reset it. A drag that is cancelled (a button took the card, the deck was disabled) no longer commits, and after a short flick the next card grows to full size instead of jumping. A card sent up now flies away instead of vanishing at once, and a card flicked again before the screen has updated commits only once.
