---
"@hjmds/react-native": minor
---

Cards, overlays and lists separate by one thing at a time. `Card` rests on a hairline without a shadow, and a `List` inside a `Card` draws no frame of its own. `Menu`, `Dialog`, `Popover` and floating bars use the shadow alone in light and a line in dark. `ListRow` shows a press as an inset shape.

- `Sheet` is as tall as its content, the first content sits right under the handle, and one or two footer buttons fill the width in equal cells. The new `minSize` keeps a least height for a body that changes while open. A drag moves the scrim with the panel, resists upward and hands its speed to the settle or close. `FilterSheet` follows its content too, instead of `large`.
- `ShareSheet` draws people as unfilled circles with a check, puts copy and share right under them, and shows the send button only once someone is chosen.
- `BottomCTA` and a `ScreenLayout` footer dissolve into the ground instead of drawing a line or shadow, and only while content continues below (`contentBelow`). Bar buttons are `large`, so screens that computed the bar height need the new one.
- `Toast` can be swiped away and `Notice` draws its tone icon by default.
- `Avatar` with an `action` now occupies its drawn size; the 44 touch target reaches out through `hitSlop`.

Overlays keep only a short fade under reduced motion.
