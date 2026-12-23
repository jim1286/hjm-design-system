---
"@hjmds/react": minor
---

Overlays leave with a transition instead of disappearing. From the moment a close is requested the panel is inert and hidden from assistive technology, and it leaves the document when the transition ends. Reopening midway continues from the current position. Keyboard actions skip the motion, and reduced motion keeps only a short fade.

- `Sheet` can be dragged closed, resists upward and is as tall as its content; `FilterSheet` no longer defaults to `large`. `Toast` can be swiped away.
- `Menu` `onActionAfterDismiss` runs once the menu has left the document. Tests that expect an overlay to be gone right after closing need to wait for it.
- `ShareSheet` puts copy and share right under the people, and shows the send button only once someone is chosen.
- `ContentTransition` and `TextTransition` run on browser animations; `framer-motion` is no longer needed for them (only `menu-morph`'s `bloom-menu` still asks for it).
